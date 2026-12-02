import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { toApiObject } from '@/lib/mongo-json';
import Merchant from '@/models/Merchant';
import User from '@/models/User';
import Listing from '@/models/Listing';
import Worker from '@/models/Worker';

export async function POST(req) {
  try {
    await connectToDatabase();
    const { name, phone, shopName, district, state, pincode, preferredLang = 'hi' } = await req.json();

    if (![name, phone, shopName, district, state, pincode].every((value) => typeof value === 'string' && value.trim())) {
      return NextResponse.json(
        { error: 'All fields (name, phone, shopName, district, state, pincode) are required.' },
        { status: 400 }
      );
    }

    const user = await User.create({ name, phone, role: 'MERCHANT', preferredLang });
    let merchant;
    try {
      merchant = await Merchant.create({ userId: user._id, shopName, district, state, pincode, profileImageUrl });
    } catch (error) {
      await User.deleteOne({ _id: user._id });
      throw error;
    }

    return NextResponse.json(
      { success: true, data: { ...toApiObject(user), merchant: toApiObject(merchant) } },
      { status: 201 }
    );
  } catch (error) {
    if (error.code === 11000) {
      return NextResponse.json({ error: 'A merchant with this phone number already exists.' }, { status: 409 });
    }
    console.error('Merchant registration failed:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function GET() {
  try {
    await connectToDatabase();
    const merchants = await Merchant.find().populate('userId', 'name phone preferredLang').lean();
    const data = await Promise.all(
      merchants.map(async (merchant) => {
        const [listings, workers] = await Promise.all([
          Listing.countDocuments({ merchantId: merchant._id }),
          Worker.countDocuments({ merchantId: merchant._id }),
        ]);
        const { _id, userId, ...merchantFields } = merchant;
        const user = userId;
        return {
          ...merchantFields,
          id: String(_id),
          userId: user?._id ? String(user._id) : userId,
          user: user ? { id: String(user._id), name: user.name, phone: user.phone, preferredLang: user.preferredLang } : null,
          _count: { listings, workers },
        };
      })
    );
    return NextResponse.json({ data });
  } catch (error) {
    console.error('Merchant fetch failed:', error);
    return NextResponse.json({ error: 'Failed to fetch merchants' }, { status: 500 });
  }
}
