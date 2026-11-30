import { NextResponse } from 'next/server';
import { deleteMerchantImage, isCloudinaryConfigured, uploadMerchantImage } from '@/lib/cloudinary';
import { connectToDatabase } from '@/lib/mongodb';
import { toApiObject } from '@/lib/mongo-json';
import Merchant from '@/models/Merchant';
import User from '@/models/User';
import Listing from '@/models/Listing';
import Worker from '@/models/Worker';

export const runtime = 'nodejs';

const MAX_PROFILE_IMAGE_BYTES = 5 * 1024 * 1024;
const IMAGE_TYPES = {
  'image/jpeg': (bytes) => bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff,
  'image/png': (bytes) => bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  'image/webp': (bytes) => bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP',
};

function parseOptionalCoordinate(value) {
  if (value === undefined || value === null || value === '') return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : NaN;
}

export async function POST(req) {
  let user;
  let uploadedImagePublicId;

  try {
    await connectToDatabase();
    let body;
    let imageFile = null;
    if (req.headers.get('content-type')?.includes('multipart/form-data')) {
      const formData = await req.formData();
      body = Object.fromEntries([...formData.entries()].filter(([key]) => key !== 'profileImage'));
      const candidate = formData.get('profileImage');
      if (candidate && typeof candidate !== 'string' && candidate.size > 0) imageFile = candidate;
    } else {
      body = await req.json();
    }

    const { name, phone, shopName, district, state, pincode, preferredLang = 'hi' } = body;
    const latitude = parseOptionalCoordinate(body.latitude);
    const longitude = parseOptionalCoordinate(body.longitude);

    if (![name, phone, shopName, district, state, pincode].every((value) => typeof value === 'string' && value.trim())) {
      return NextResponse.json(
        { error: 'All fields (name, phone, shopName, district, state, pincode) are required.' },
        { status: 400 }
      );
    }

    if (Number.isNaN(latitude) || latitude < -90 || latitude > 90 || Number.isNaN(longitude) || longitude < -180 || longitude > 180) {
      return NextResponse.json({ error: 'Latitude must be between -90 and 90, and longitude between -180 and 180.' }, { status: 400 });
    }

    let profileImageUrl = null;
    let profileImagePublicId = null;
    if (imageFile) {
      if (imageFile.size > MAX_PROFILE_IMAGE_BYTES) {
        return NextResponse.json({ error: 'Profile image must be 5 MB or smaller.' }, { status: 400 });
      }
      const isValidImageType = IMAGE_TYPES[imageFile.type];
      if (!isValidImageType) {
        return NextResponse.json({ error: 'Profile image must be PNG, JPEG, or WebP.' }, { status: 400 });
      }

      const imageBytes = Buffer.from(await imageFile.arrayBuffer());
      if (!isValidImageType(imageBytes)) {
        return NextResponse.json({ error: 'The uploaded file is not a valid image of the selected type.' }, { status: 400 });
      }
      if (!isCloudinaryConfigured()) {
        return NextResponse.json({ error: 'Profile photo storage is not configured. Add the Cloudinary credentials to the app environment.' }, { status: 503 });
      }

      try {
        const upload = await uploadMerchantImage(imageBytes);
        profileImageUrl = upload.url;
        profileImagePublicId = upload.publicId;
        uploadedImagePublicId = upload.publicId;
      } catch (error) {
        console.error('Cloudinary merchant photo upload failed:', error);
        return NextResponse.json({ error: 'Profile photo upload failed. Please try again.' }, { status: 502 });
      }
    }

    user = await User.create({ name, phone, role: 'MERCHANT', preferredLang });
    let merchant;
    try {
      merchant = await Merchant.create({
        userId: user._id,
        shopName,
        district,
        state,
        pincode,
        latitude,
        longitude,
        profileImageUrl,
        profileImagePublicId,
      });
    } catch (error) {
      await User.deleteOne({ _id: user._id });
      throw error;
    }

    return NextResponse.json(
      { success: true, data: { ...toApiObject(user), merchant: toApiObject(merchant) } },
      { status: 201 }
    );
  } catch (error) {
    if (uploadedImagePublicId) await deleteMerchantImage(uploadedImagePublicId).catch(() => {});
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
