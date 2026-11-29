import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { toApiObject } from '@/lib/mongo-json';
import Merchant from '@/models/Merchant';
import Worker from '@/models/Worker';

export async function POST(req) {
  try {
    await connectToDatabase();
    const { merchantId, name, phone, wageType = 'DAILY', baseRate } = await req.json();
    const rate = Number(baseRate);
    if (!merchantId || typeof name !== 'string' || !name.trim() || !Number.isFinite(rate) || rate < 0) {
      return NextResponse.json({ error: 'merchantId, name, and a valid non-negative baseRate are required.' }, { status: 400 });
    }
    if (!['DAILY', 'CONTRACT'].includes(wageType)) {
      return NextResponse.json({ error: 'wageType must be DAILY or CONTRACT.' }, { status: 400 });
    }
    if (!(await Merchant.exists({ _id: merchantId }))) {
      return NextResponse.json({ error: 'Merchant not found.' }, { status: 404 });
    }
    const worker = await Worker.create({ merchantId, name, phone: phone || null, wageType, baseRate: rate });
    return NextResponse.json({ success: true, data: toApiObject(worker) }, { status: 201 });
  } catch (error) {
    console.error('Worker creation failed:', error);
    return NextResponse.json({ error: 'Failed to create worker.' }, { status: 500 });
  }
}

export async function GET(req) {
  try {
    await connectToDatabase();
    const merchantId = new URL(req.url).searchParams.get('merchantId');
    if (!merchantId) return NextResponse.json({ error: 'merchantId is required' }, { status: 400 });
    const workers = await Worker.find({ merchantId, isActive: true }).sort({ createdAt: 1 });
    return NextResponse.json({ data: workers.map(toApiObject) });
  } catch (error) {
    console.error('Worker fetch failed:', error);
    return NextResponse.json({ error: 'Failed to fetch workers.' }, { status: 500 });
  }
}
