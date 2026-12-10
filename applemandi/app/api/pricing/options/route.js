import { NextResponse } from 'next/server';

const PYTHON_ENGINE_URL = process.env.PRICING_ENGINE_URL || 'http://127.0.0.1:8001';

export async function GET(req) {
  const { searchParams } = new URL(req.url);
  const district = searchParams.get('district');
  const variety = searchParams.get('variety');
  if (!district || !variety) {
    return NextResponse.json({ error: 'District and variety are required.' }, { status: 400 });
  }

  try {
    const query = new URLSearchParams({ district, variety });
    const res = await fetch(`${PYTHON_ENGINE_URL}/options?${query}`, { cache: 'no-store' });
    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch (error) {
    console.error('Could not load CatBoost series options:', error);
    return NextResponse.json(
      { error: 'The pricing service is unavailable. Start it to load supported market and grade series.' },
      { status: 503 }
    );
  }
}
