import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { createMerchantSession, setMerchantSessionCookie, verifyPassword } from '@/lib/merchant-auth';
import Merchant from '@/models/Merchant';
import User from '@/models/User';

export async function POST(request) {
  try {
    await connectToDatabase();
    const { phone, password } = await request.json();
    if (typeof phone !== 'string' || typeof password !== 'string') {
      return NextResponse.json({ error: 'Enter your phone number and password.' }, { status: 400 });
    }
    const user = await User.findOne({ phone: phone.trim(), role: 'MERCHANT' }).select('+passwordHash');
    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      return NextResponse.json({ error: 'Phone number or password is incorrect.' }, { status: 401 });
    }
    const merchant = await Merchant.findOne({ userId: user._id });
    if (!merchant) return NextResponse.json({ error: 'Your merchant login is valid, but its shop profile is missing. Complete merchant setup to restore it.' }, { status: 409 });
    const response = NextResponse.json({ success: true });
    return setMerchantSessionCookie(response, createMerchantSession(user._id));
  } catch (error) {
    console.error('Merchant login failed:', error);
    return NextResponse.json({ error: 'Unable to sign in right now.' }, { status: 500 });
  }
}

export async function DELETE() {
  const response = NextResponse.json({ success: true });
  response.cookies.set('applemandi_merchant_session', '', {
    httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 0,
  });
  return response;
}
