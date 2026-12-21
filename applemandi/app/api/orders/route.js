import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import Listing from '@/models/Listing';
import Merchant from '@/models/Merchant';
import Order from '@/models/Order';
import { toApiObject } from '@/lib/mongo-json';

export async function POST(request) {
  try {
    const body = await request.json();
    const listingId = typeof body.listingId === 'string' ? body.listingId.trim() : '';
    const buyerName = typeof body.buyerName === 'string' ? body.buyerName.trim() : '';
    const buyerPhone = typeof body.buyerPhone === 'string' ? body.buyerPhone.trim() : '';
    const buyerNote = typeof body.buyerNote === 'string' ? body.buyerNote.trim() : '';
    const quantity = Number(body.quantity);
    if (!listingId || !buyerName || buyerName.length > 100 || !/^\+?[\d\s()-]{7,20}$/.test(buyerPhone) || buyerNote.length > 1000 || !Number.isFinite(quantity) || quantity <= 0) {
      return NextResponse.json({ error: 'Enter your name, a valid phone number, and a positive quantity.' }, { status: 400 });
    }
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
        unitPrice: listing.askingPricePerUnit, totalPrice: quantity * listing.askingPricePerUnit,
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
