import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { deleteMerchantImage, uploadMerchantImage } from '@/lib/cloudinary';
import { getMerchantSession, hashPassword, verifyPassword } from '@/lib/merchant-auth';
import Merchant from '@/models/Merchant';
import User from '@/models/User';
import Listing from '@/models/Listing';
import Review from '@/models/Review';
import Order from '@/models/Order';
import { toApiObject } from '@/lib/mongo-json';

export async function GET(request) {
  try {
    const session = getMerchantSession(request);
    if (!session) return NextResponse.json({ error: 'Please sign in to manage your profile.' }, { status: 401 });
    await connectToDatabase();
    const merchant = await Merchant.findOne({ userId: session.sub }).lean();
    if (!merchant) return NextResponse.json({ error: 'No shop profile is linked to this login. Complete merchant setup to restore it.' }, { status: 404 });
    const user = await User.findById(session.sub).select('name phone preferredLang').lean();
    if (!user) return NextResponse.json({ error: 'Merchant account not found.' }, { status: 404 });
    const merchantId = String(merchant._id);
    const [listings, reviews, orders] = await Promise.all([
      Listing.find({ merchantId }).sort({ createdAt: -1 }).lean(),
      Review.find({ merchantId }).sort({ createdAt: -1 }).limit(10).lean(),
      Order.find({ merchantId }).sort({ createdAt: -1 }).limit(50).lean(),
    ]);
    const { _id, userId, ...merchantFields } = merchant;
    return NextResponse.json({ data: {
      ...merchantFields,
      id: String(_id),
      userId: String(userId),
      name: user.name,
      phone: user.phone,
      preferredLang: user.preferredLang,
      listings: listings.map(toApiObject),
      reviews: reviews.map(toApiObject),
      orders: orders.map(toApiObject),
      ordersAvailable: true,
    } });
  } catch (error) {
    console.error('Merchant profile fetch failed:', error);
    return NextResponse.json({ error: 'Unable to load your profile.' }, { status: 500 });
  }
}

export async function PATCH(request) {
  let uploadedImage;
  try {
    const session = getMerchantSession(request);
    if (!session) return NextResponse.json({ error: 'Please sign in to manage your profile.' }, { status: 401 });
    await connectToDatabase();
    const form = await request.formData();
    const name = form.get('name')?.trim();
    const phone = form.get('phone')?.trim();
    const shopName = form.get('shopName')?.trim();
    const district = form.get('district')?.trim();
    const state = form.get('state')?.trim();
    const pincode = form.get('pincode')?.trim();
    const preferredLang = form.get('preferredLang')?.trim() || 'hi';
    if (![name, phone, shopName, district, state, pincode].every(Boolean)) {
      return NextResponse.json({ error: 'Name, phone, shop, district, state, and pincode are required.' }, { status: 400 });
    }

    const user = await User.findById(session.sub).select('+passwordHash');
    const merchant = await Merchant.findOne({ userId: session.sub });
    if (!user || !merchant) return NextResponse.json({ error: 'Merchant account not found.' }, { status: 404 });
    const conflict = await User.findOne({ phone, _id: { $ne: user._id } }).select('_id');
    if (conflict) return NextResponse.json({ error: 'That phone number is already in use.' }, { status: 409 });

    const currentPassword = form.get('currentPassword');
    const newPassword = form.get('newPassword');
    if (currentPassword || newPassword) {
      if (typeof currentPassword !== 'string' || !(await verifyPassword(currentPassword, user.passwordHash))) {
        return NextResponse.json({ error: 'Enter your current password to change it.' }, { status: 400 });
      }
      if (typeof newPassword !== 'string' || newPassword.length < 8) {
        return NextResponse.json({ error: 'Your new password must be at least 8 characters.' }, { status: 400 });
      }
      user.passwordHash = await hashPassword(newPassword);
    }

    const latitude = form.get('latitude')?.trim();
    const longitude = form.get('longitude')?.trim();
    const latitudeNumber = latitude ? Number(latitude) : null;
    const longitudeNumber = longitude ? Number(longitude) : null;
    if ((latitude && !Number.isFinite(latitudeNumber)) || (longitude && !Number.isFinite(longitudeNumber))) {
      return NextResponse.json({ error: 'Enter valid map coordinates.' }, { status: 400 });
    }

    const photo = form.get('profileImage');
    if (photo && typeof photo.arrayBuffer === 'function' && photo.size > 0) {
      if (!['image/png', 'image/jpeg', 'image/webp'].includes(photo.type) || photo.size > 5 * 1024 * 1024) {
        return NextResponse.json({ error: 'Photo must be PNG, JPEG, or WebP and no larger than 5 MB.' }, { status: 400 });
      }
      uploadedImage = await uploadMerchantImage(Buffer.from(await photo.arrayBuffer()));
    }

    user.name = name;
    user.phone = phone;
    user.preferredLang = preferredLang;
    await user.save();
    Object.assign(merchant, { shopName, district, state, pincode, latitude: latitudeNumber, longitude: longitudeNumber });
    if (uploadedImage) {
      const oldImageId = merchant.profileImagePublicId;
      merchant.profileImageUrl = uploadedImage.url;
      merchant.profileImagePublicId = uploadedImage.publicId;
      if (oldImageId) await deleteMerchantImage(oldImageId).catch(() => {});
    }
    await merchant.save();
    return NextResponse.json({ success: true });
  } catch (error) {
    if (uploadedImage?.publicId) await deleteMerchantImage(uploadedImage.publicId).catch(() => {});
    if (error.code === 11000) return NextResponse.json({ error: 'That phone number is already in use.' }, { status: 409 });
    console.error('Merchant profile update failed:', error);
    return NextResponse.json({ error: 'Unable to save your profile.' }, { status: 500 });
  }
}
