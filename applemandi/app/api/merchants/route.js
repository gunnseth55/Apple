import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { toApiObject } from '@/lib/mongo-json';
import Merchant from '@/models/Merchant';
import User from '@/models/User';
import Listing from '@/models/Listing';
import Worker from '@/models/Worker';
import { uploadMerchantImage, deleteMerchantImage } from '@/lib/cloudinary';
import { hashPassword, verifyPassword } from '@/lib/merchant-auth';

export async function POST(req) {
  let user;
  let createdUser = false;
  let uploadedImage;
  try {
    await connectToDatabase();
    const formData = await req.formData();
    const name= formData.get('name')?.trim();
    const phone= formData.get('phone')?.trim();
    const password = formData.get('password');
    const shopName= formData.get('shopName')?.trim();
     const district = formData.get('district')?.trim();
    const state = formData.get('state')?.trim();
    const pincode = formData.get('pincode')?.trim();
    const preferredLang = formData.get('preferredLang')?.trim() || 'hi';
    const latitudeValue = formData.get('latitude')?.trim();
    const longitudeValue = formData.get('longitude')?.trim();
    const profileImage = formData.get('profileImage');

    if (![name, phone, shopName, district, state, pincode, password].every(Boolean) || typeof password !== 'string' || password.length < 8){
      return NextResponse.json(
        {error : 'Name, phone, shop, district, state, pincode, and a password of at least 8 characters are required.'},
        {status: 400}
      );
    }
    let latitude=null;
    let longitude=null ;
    if (latitudeValue){
      latitude=Number(latitudeValue);
      if(!Number.isFinite(latitude)){
        return NextResponse.json({error: 'Latitude must be a valid number'}, {status: 400});
      }
    }
    if(longitudeValue){
      longitude=Number(longitudeValue);
      if(!Number.isFinite(longitude)){
        return NextResponse.json({error: 'Longitude must be a valid number'}, {status: 400});
      }
    }

    if( profileImage && typeof profileImage.arrayBuffer === 'function'){
      const allowedTypes=['image/png', 'image/jpeg', 'image/webp'];
      if(!allowedTypes.includes(profileImage.type)){
        return NextResponse.json(
          {error: 'Photo must be PNG, JPED or WebP'},
        {status: 400})
      }
      if(profileImage.size >5*1024*1024){
         return NextResponse.json(
          { error: 'Photo must be no larger than 5 MB.' },
          { status: 400 }
        );
      }
    }

    if (![name, phone, shopName, district, state, pincode].every((value) => typeof value === 'string' && value.trim())) {
      return NextResponse.json(
        { error: 'All fields (name, phone, shopName, district, state, pincode) are required.' },
        { status: 400 }
      );
    }
    const existingUser = await User.findOne({ phone }).select('+passwordHash');
    if (existingUser) {
      if (existingUser.role !== 'MERCHANT') {
        return NextResponse.json({ error: 'This phone number belongs to a non-merchant account.' }, { status: 409 });
      }
      if (!(await verifyPassword(password, existingUser.passwordHash))) {
        return NextResponse.json({ error: 'This phone number already has an account. Enter that account password to restore its shop profile.' }, { status: 401 });
      }
      if (await Merchant.exists({ userId: existingUser._id })) {
        return NextResponse.json({ error: 'This account already has a shop profile. Sign in to manage it.' }, { status: 409 });
      }
      user = existingUser;
      user.name = name;
      user.preferredLang = preferredLang;
      await user.save();
    } else {
      user = await User.create({
        name,
        phone,
        role: 'MERCHANT',
        preferredLang,
        passwordHash: await hashPassword(password),
      });
      createdUser = true;
    }
    let profileImageUrl=null;
    let profileImagePublicId= null;

    if (profileImage && typeof profileImage.arrayBuffer === 'function') {
      uploadedImage = await uploadMerchantImage(
        Buffer.from(await profileImage.arrayBuffer())
      );
      profileImageUrl = uploadedImage.url;
      profileImagePublicId = uploadedImage.publicId;
    }
    const merchant= await Merchant.create({
        userId: user._id,
      shopName,
      district,
      state,
      pincode,
      profileImageUrl,
      profileImagePublicId,
      latitude,
      longitude,
    })

    return NextResponse.json(
      { success: true, data: {
        id: String(user._id), name: user.name, phone: user.phone, role: user.role,
        preferredLang: user.preferredLang, merchant: toApiObject(merchant),
      } },
      { status: 201 }
    );
  } catch (error) {
      if (user && createdUser) {
      await User.deleteOne({ _id: user._id }).catch(() => {});
    }

    if (uploadedImage?.publicId) {
      await deleteMerchantImage(uploadedImage.publicId).catch(() => {});
    }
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
