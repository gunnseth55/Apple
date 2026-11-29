import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { toApiObject } from '@/lib/mongo-json';
import Merchant from '@/models/Merchant';
import Listing from '@/models/Listing';

const PYTHON_ENGINE_URL = process.env.PRICING_ENGINE_URL || 'http://127.0.0.1:8000';

async function fetchModelPrediction(variety, district) {
  try {
    const res = await fetch(`${PYTHON_ENGINE_URL}/predict`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ variety, district }),
      cache: 'no-store',
    });
    if (!res.ok) throw new Error(`Model service error: ${res.statusText}`);
    const data = await res.json();
    return data.prediction;
  } catch (err) {
    console.warn('Falling back to default band due to ML service downtime:', err.message);
    return { suggestedMinPrice: 70, expectedMedianPrice: 90, suggestedMaxPrice: 110 };
  }
}

export async function POST(req) {
  try {
    await connectToDatabase();
    const body = await req.json();
    const { merchantId, cropType = 'Apple', variety, unit = 'kg' } = body;
    const quantity = Number(body.quantity);
    const askingPricePerUnit = Number(body.askingPricePerUnit);

    if (!merchantId || !variety || !Number.isFinite(quantity) || quantity <= 0 || !Number.isFinite(askingPricePerUnit) || askingPricePerUnit < 0) {
      return NextResponse.json(
        { error: 'merchantId, variety, a positive quantity, and a valid asking price are required.' },
        { status: 400 }
      );
    }

    const merchant = await Merchant.findById(merchantId);
    if (!merchant) return NextResponse.json({ error: 'Merchant not found' }, { status: 404 });

    const prediction = await fetchModelPrediction(variety, merchant.district);
    const { suggestedMinPrice, suggestedMaxPrice, expectedMedianPrice } = prediction;
    const status = askingPricePerUnit < suggestedMinPrice * 0.6 || askingPricePerUnit > suggestedMaxPrice * 1.4
      ? 'FLAGGED_ANOMALY'
      : 'ACTIVE';
    const listing = await Listing.create({
      merchantId, cropType, variety, quantity, unit, askingPricePerUnit,
      suggestedMinPrice, suggestedMaxPrice, status,
    });

    return NextResponse.json(
      {
        success: true,
        data: toApiObject(listing),
        modelDetails: {
          district: merchant.district,
          expectedMedian: expectedMedianPrice,
          suggestedRange: [suggestedMinPrice, suggestedMaxPrice],
          isAnomaly: status === 'FLAGGED_ANOMALY',
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Error creating listing:', error);
    return NextResponse.json({ error: 'Failed to create listing' }, { status: 500 });
  }
}
