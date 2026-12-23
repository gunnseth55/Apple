import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import Listing from '@/models/Listing';
import Merchant from '@/models/Merchant';
import Order from '@/models/Order';
import { toApiObject } from '@/lib/mongo-json';
import { calculateOrderTotal, parsePurchaseRequest } from '@/lib/order-domain.mjs';

export async function POST(request) {
  try {
    const parsed = parsePurchaseRequest(await request.json());
    if (!parsed.valid) return NextResponse.json({ error: parsed.error }, { status: 400 });
    const { listingId, buyerName, buyerPhone, buyerNote, quantity } = parsed.data;
    await connectToDatabase();
    const listing = await Listing.findOneAndUpdate(
      { _id: listingId, status: 'ACTIVE', quantity: { $gte: quantity } },
      { $inc: { quantity: -quantity } },
      { new: true }
    ).lean();
    if (!listing) return NextResponse.json({ error: 'This listing is unavailable or does not have enough stock.' }, { status: 409 });
    const merchant = await Merchant.findById(listing.merchantId).select('shopName').lean();
    if (!merchant) {
      await Listing.updateOne({ _id: listingId }, { $inc: { quantity } });
      return NextResponse.json({ error: 'The merchant for this listing could not be found.' }, { status: 404 });
    }
    try {
      const order = await Order.create({
        merchantId: String(listing.merchantId), listingId: String(listing._id), buyerName, buyerPhone, buyerNote,
        variety: listing.variety, market: listing.market, grade: listing.grade, quantity, unit: listing.unit,
        unitPrice: listing.askingPricePerUnit, totalPrice: calculateOrderTotal(quantity, listing.askingPricePerUnit),
      });
      if (listing.quantity === 0) await Listing.updateOne({ _id: listingId, quantity: 0 }, { $set: { status: 'SOLD_OUT' } });
      return NextResponse.json({ success: true, data: { order: toApiObject(order), shopName: merchant.shopName } }, { status: 201 });
    } catch (error) {
      await Listing.updateOne({ _id: listingId }, [{ $set: { quantity: { $add: ['$quantity', quantity] }, status: 'ACTIVE' } }]);
      throw error;
    }
  } catch (error) {
    console.error('Order request failed:', error);
    return NextResponse.json({ error: 'Unable to place your purchase request.' }, { status: 500 });
  }
}
