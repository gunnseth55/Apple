import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { toApiObject } from '@/lib/mongo-json';
import Merchant from '@/models/Merchant';
import Worker from '@/models/Worker';
import { getMerchantSession } from '@/lib/merchant-auth';

export async function POST(req) {
  try {
    const session = getMerchantSession(req);
    if (!session) return NextResponse.json({ error: 'Sign in to your merchant account to manage workers.' }, { status: 401 });
    await connectToDatabase();
    const { name, phone, wageType = 'DAILY', baseRate } = await req.json();
    const rate = Number(baseRate);
    if (typeof name !== 'string' || !name.trim() || !Number.isFinite(rate) || rate < 0) {
      return NextResponse.json({ error: 'Name and a valid non-negative base rate are required.' }, { status: 400 });
    }
    if (!['DAILY', 'CONTRACT'].includes(wageType)) {
      return NextResponse.json({ error: 'wageType must be DAILY or CONTRACT.' }, { status: 400 });
    }
    const merchant = await Merchant.findOne({ userId: session.sub }).select('_id');
    if (!merchant) return NextResponse.json({ error: 'No shop profile is linked to this login.' }, { status: 404 });
    const worker = await Worker.create({ merchantId: String(merchant._id), name, phone: phone || null, wageType, baseRate: rate });
    return NextResponse.json({ success: true, data: toApiObject(worker) }, { status: 201 });
  } catch (error) {
    console.error('Worker creation failed:', error);
    return NextResponse.json({ error: 'Failed to create worker.' }, { status: 500 });
  }
}

export async function GET(req) {
  try {
    const session = getMerchantSession(req);
    if (!session) return NextResponse.json({ error: 'Sign in to your merchant account to manage workers.' }, { status: 401 });
    await connectToDatabase();
    const merchant = await Merchant.findOne({ userId: session.sub }).select('_id');
    if (!merchant) return NextResponse.json({ error: 'No shop profile is linked to this login.' }, { status: 404 });
    const merchantId = String(merchant._id);
    const workers = await Worker.find({ merchantId, isActive: true }).sort({ createdAt: 1 });
    return NextResponse.json({ data: workers.map(toApiObject) });
  } catch (error) {
    console.error('Worker fetch failed:', error);
    return NextResponse.json({ error: 'Failed to fetch workers.' }, { status: 500 });
  }
}
