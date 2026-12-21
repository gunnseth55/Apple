import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { getMerchantSession } from '@/lib/merchant-auth';
import Merchant from '@/models/Merchant';
import Order from '@/models/Order';
import Listing from '@/models/Listing';
import { toApiObject } from '@/lib/mongo-json';

export async function GET(request) {
  try {
    const session = getMerchantSession(request);
    if (!session) return NextResponse.json({ error: 'Please sign in to view orders.' }, { status: 401 });
    await connectToDatabase();
    const merchant = await Merchant.findOne({ userId: session.sub }).select('_id').lean();
    if (!merchant) return NextResponse.json({ error: 'Merchant account not found.' }, { status: 404 });
    const orders = await Order.find({ merchantId: String(merchant._id) }).sort({ createdAt: -1 }).limit(50).lean();
    return NextResponse.json({ data: orders.map(toApiObject) });
  } catch (error) {
    console.error('Merchant order fetch failed:', error);
    return NextResponse.json({ error: 'Unable to load orders.' }, { status: 500 });
  }
}

export async function PATCH(request) {
  try {
    const session = getMerchantSession(request);
    if (!session) return NextResponse.json({ error: 'Please sign in to manage orders.' }, { status: 401 });
    const { orderId, status } = await request.json();
    if (typeof orderId !== 'string' || !['ACCEPTED', 'REJECTED', 'COMPLETED'].includes(status)) {
      return NextResponse.json({ error: 'Invalid order update.' }, { status: 400 });
    }
    await connectToDatabase();
    const merchant = await Merchant.findOne({ userId: session.sub }).select('_id').lean();
    if (!merchant) return NextResponse.json({ error: 'Merchant account not found.' }, { status: 404 });
    const merchantId = String(merchant._id);
    const order = await Order.findOne({ _id: orderId, merchantId });
    if (!order) return NextResponse.json({ error: 'Order not found.' }, { status: 404 });
    const allowed = (order.status === 'PENDING' && ['ACCEPTED', 'REJECTED'].includes(status)) || (order.status === 'ACCEPTED' && status === 'COMPLETED');
    if (!allowed) return NextResponse.json({ error: 'This order can no longer be changed to that status.' }, { status: 409 });
    const updated = await Order.findOneAndUpdate({ _id: orderId, merchantId, status: order.status }, { $set: { status } }, { new: true });
    if (!updated) return NextResponse.json({ error: 'The order changed. Refresh and try again.' }, { status: 409 });
    if (status === 'REJECTED') {
      await Listing.updateOne({ _id: order.listingId }, [{ $set: { quantity: { $add: ['$quantity', order.quantity] }, status: 'ACTIVE' } }]);
    }
    return NextResponse.json({ success: true, data: toApiObject(updated) });
  } catch (error) {
    console.error('Merchant order update failed:', error);
    return NextResponse.json({ error: 'Unable to update order.' }, { status: 500 });
  }
}
