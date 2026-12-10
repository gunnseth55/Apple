import { NextResponse } from 'next/server';

const PYTHON_ENGINE_URL = process.env.PRICING_ENGINE_URL || 'http://127.0.0.1:8001';

export async function GET(req) {
  const { searchParams } = new URL(req.url);
  const district = searchParams.get('district');
  const market = searchParams.get('market');
  const variety = searchParams.get('variety');
  const grade = searchParams.get('grade');

  if (![district, market, variety, grade].every(Boolean)) {
    return NextResponse.json(
      { error: 'District, market, variety, and grade are required for a model prediction.' },
      { status: 400 }
    );
  }

  try {
    const res = await fetch(`${PYTHON_ENGINE_URL}/predict`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ district, market, variety, grade }),
      cache: 'no-store',
    });
    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch (error) {
    console.error('CatBoost prediction service is unavailable:', error);
    return NextResponse.json(
      { error: 'The CatBoost prediction service is unavailable. Start the pricing engine and try again.' },
      { status: 503 }
    );
  }
}
