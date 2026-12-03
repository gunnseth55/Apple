import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import Merchant from '@/models/Merchant';

export async function GET() {
  try {
    await connectToDatabase();
    const merchants = await Merchant.find()
      .select('shopName district state profileImageUrl rating totalReviews createdAt')
      .sort({ rating: -1, totalReviews: -1, createdAt: -1 })
      .limit(3)
      .lean();

    return NextResponse.json({
      data: merchants.map(({ _id, ...merchant }) => ({
        id: String(_id),
        ...merchant,
      })),
    });
  } catch (error) {
    console.error('Top orchardists fetch failed:', error);
    return NextResponse.json({ error: 'Unable to load orchardists.' }, { status: 500 });
  }
}
