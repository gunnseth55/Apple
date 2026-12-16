import { NextResponse } from 'next/server';

const PYTHON_ENGINE_URL = process.env.PRICING_ENGINE_URL || 'http://127.0.0.1:8001';

export async function GET() {
  try {
    const res = await fetch(`${PYTHON_ENGINE_URL}/predictions`, { cache: 'no-store' });
    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch (error) {
    console.error('Could not load regional CatBoost predictions:', error);
    return NextResponse.json(
      { error: 'The CatBoost prediction service is unavailable. Start the pricing engine and try again.' },
      { status: 503 }
    );
  }
}
