import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { toApiObject } from '@/lib/mongo-json';
import Listing from '@/models/Listing';
import Merchant from '@/models/Merchant';

export async function GET(_request, { params }) {
  try {
    await connectToDatabase();
    const { id } = await params;
    const listing = await Listing.findOne({ _id: id, status: 'ACTIVE', quantity: { $gt: 0 } }).lean();
    if (!listing) return NextResponse.json({ error: 'This listing is no longer available.' }, { status: 404 });
    const merchant = await Merchant.findById(listing.merchantId)
      .select('shopName district state userId')
      .populate({ path: 'userId', select: 'phone' })
      .lean();
    if (!merchant) return NextResponse.json({ error: 'The merchant for this listing could not be found.' }, { status: 404 });
    return NextResponse.json({ data: { ...toApiObject(listing), merchant: toApiObject(merchant) } });
  } catch (error) {
    console.error('Listing details fetch failed:', error);
    return NextResponse.json({ error: 'Unable to load this listing.' }, { status: 500 });
  }
}
