import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { toApiObject } from '@/lib/mongo-json';
import Merchant from '@/models/Merchant';
import Listing from '@/models/Listing';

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
    await connectToDatabase();
    const body = await req.json();
    const { merchantId, cropType = 'Apple', variety, market, grade, unit = 'kg' } = body;
    const quantity = Number(body.quantity);
    const askingPricePerUnit = Number(body.askingPricePerUnit);

    if (!merchantId || !variety || !market || !grade || !Number.isFinite(quantity) || quantity <= 0 || !Number.isFinite(askingPricePerUnit) || askingPricePerUnit < 0) {
      return NextResponse.json(
        { error: 'merchantId, variety, market, grade, a positive quantity, and a valid asking price are required.' },
        { status: 400 }
      );
    }

    const merchant = await Merchant.findById(merchantId);
    if (!merchant) return NextResponse.json({ error: 'Merchant not found' }, { status: 404 });

    const modelResult = await fetchModelPrediction({ variety, district: merchant.district, market, grade });
    const { suggestedMinPrice, suggestedMaxPrice, expectedMedianPrice } = modelResult.prediction;
    const kilogramsPerUnit = { kg: 1, quintal: 100, crate: 20, Carton: 20 }[unit] || 1;
    const askingPricePerKg = askingPricePerUnit / kilogramsPerUnit;
    const priceGuidanceStale = modelResult.features.daysSincePreviousReport > 90;
    const status = !priceGuidanceStale && (askingPricePerKg < suggestedMinPrice * 0.6 || askingPricePerKg > suggestedMaxPrice * 1.4)
      ? 'FLAGGED_ANOMALY'
      : 'ACTIVE';
    const listing = await Listing.create({
      merchantId, cropType, variety, market, grade, quantity, unit, askingPricePerUnit,
      suggestedMinPrice, suggestedMaxPrice, status,
    });

    return NextResponse.json(
      {
        success: true,
        data: toApiObject(listing),
        modelDetails: {
          district: merchant.district,
          market,
          grade,
          expectedMedian: expectedMedianPrice,
          suggestedRange: [suggestedMinPrice, suggestedMaxPrice],
          priceGuidanceStale,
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
