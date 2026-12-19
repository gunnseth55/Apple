import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { toApiObject } from '@/lib/mongo-json';
import Merchant from '@/models/Merchant';
import Listing from '@/models/Listing';
import { getMerchantSession } from '@/lib/merchant-auth';

const PYTHON_ENGINE_URL = process.env.PRICING_ENGINE_URL || 'http://127.0.0.1:8001';

async function fetchModelPrediction({ variety, district, market, grade }) {
  try {
    const res = await fetch(`${PYTHON_ENGINE_URL}/predict`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ variety, district, market, grade }),
      cache: 'no-store',
    });
    const data = await res.json();
    if (!res.ok) {
      const error = new Error(data.detail || data.error || `Model service error: ${res.statusText}`);
      error.status = res.status;
      throw error;
    }
    return data;
  } catch (err) {
    if (err.status) throw err;
    const unavailable = new Error('The CatBoost prediction service is unavailable. The listing was not published.');
    unavailable.status = 503;
    throw unavailable;
  }
}

export async function POST(req) {
  try {
    const session = getMerchantSession(req);
    if (!session) {
      return NextResponse.json({ error: 'Sign in to your merchant account before publishing a listing.' }, { status: 401 });
    }
    await connectToDatabase();
    const body = await req.json();
    const { cropType = 'Apple', variety, market, grade, unit = 'kg' } = body;
    const quantity = Number(body.quantity);
    const askingPricePerUnit = Number(body.askingPricePerUnit);

    if (!variety || typeof market !== 'string' || typeof grade !== 'string' || !Number.isFinite(quantity) || quantity <= 0 || !Number.isFinite(askingPricePerUnit) || askingPricePerUnit < 0) {
      return NextResponse.json(
        { error: 'A variety, positive quantity, and valid asking price are required.' },
        { status: 400 }
      );
    }

    const merchant = await Merchant.findOne({ userId: session.sub });
    if (!merchant) return NextResponse.json({ error: 'No shop profile is linked to this login. Complete merchant setup to restore it before publishing.' }, { status: 404 });

    let modelResult = null;
    let guidanceUnavailable = false;
    if (market.trim() && grade.trim()) {
      try {
        modelResult = await fetchModelPrediction({ variety, district: merchant.district, market: market.trim(), grade: grade.trim() });
      } catch (error) {
        guidanceUnavailable = true;
        console.warn('Publishing listing without model guidance:', error.message);
      }
    } else {
      guidanceUnavailable = true;
    }
    const { suggestedMinPrice = null, suggestedMaxPrice = null, expectedMedianPrice = null } = modelResult?.prediction || {};
    const kilogramsPerUnit = { kg: 1, quintal: 100, crate: 20, Carton: 20 }[unit] || 1;
    const askingPricePerKg = askingPricePerUnit / kilogramsPerUnit;
    const priceGuidanceStale = modelResult ? modelResult.features.daysSincePreviousReport > 90 : false;
    const status = modelResult && !priceGuidanceStale && (askingPricePerKg < suggestedMinPrice * 0.6 || askingPricePerKg > suggestedMaxPrice * 1.4)
      ? 'FLAGGED_ANOMALY'
      : 'ACTIVE';
    const listing = await Listing.create({
      merchantId: String(merchant._id), cropType, variety, market: market.trim(), grade: grade.trim(), quantity, unit, askingPricePerUnit,
      suggestedMinPrice, suggestedMaxPrice, status,
    });

    return NextResponse.json(
      {
        success: true,
        data: toApiObject(listing),
        modelDetails: {
          district: merchant.district,
          market: market.trim(),
          grade: grade.trim(),
          expectedMedian: expectedMedianPrice,
          suggestedRange: [suggestedMinPrice, suggestedMaxPrice],
          priceGuidanceStale,
          guidanceUnavailable,
          isAnomaly: status === 'FLAGGED_ANOMALY',
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Error creating listing:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to create listing' },
      { status: error.status || 500 }
    );
  }
}
