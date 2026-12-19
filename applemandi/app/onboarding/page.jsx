'use client';
import Link from "next/link"
import Image from 'next/image';
import { useEffect, useState } from 'react';

export default function MerchantOnboarding() {
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    password: '',
    shopName: '',
    district: 'Shimla',
    state: 'Himachal Pradesh',
    pincode: '',
    preferredLang: 'hi',
    latitude: '',
    longitude: '',
  });
  const [profileImage, setProfileImage] = useState(null);
  const [profileImagePreview, setProfileImagePreview] = useState('');
  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState(null);
  const [createdMerchant, setCreatedMerchant] = useState(null);

  const districts = ['Shimla', 'Kinnaur', 'Kullu', 'Mandi', 'Chamba', 'Sirmour'];

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleImageChange = (event) => {
    const file = event.target.files?.[0] ?? null;
    setProfileImage(file);
    setProfileImagePreview(file ? URL.createObjectURL(file) : '');
  };

  useEffect(() => () => {
    if (profileImagePreview) URL.revokeObjectURL(profileImagePreview);
  }, [profileImagePreview]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setStatusMessage(null);

    try {
      const payload = new FormData();
      Object.entries(formData).forEach(([key, value]) => payload.append(key, value));
      if (profileImage) payload.append('profileImage', profileImage);

      const res = await fetch('/api/merchants', {
        method: 'POST',
        body: payload,
      });

      const rawText = await res.text();
      let data = {};
      try {
        data = rawText ? JSON.parse(rawText) : {};
      } catch {
        console.error('Non-JSON response received:', rawText);
        throw new Error(`Server returned status ${res.status}: ${rawText.slice(0, 100)}`);
      }

      if (!res.ok) {
        throw new Error(data.error || 'Registration failed.');
      }

      setStatusMessage({ type: 'success', text: 'Merchant account registered successfully!' });
      setCreatedMerchant(data.data);
    } catch (err) {
      console.error('Submission error:', err);  
      setStatusMessage({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
    <div className="absilute left-0 px-10 py-4">
      <Link href="/">
      <button className="text-emerald-600">Back</button></Link>
    </div>
    <div className="py-10 px-10 absolute right-0">
     ALREADY A MERCHANT?
       <Link href="/merchant/account">
      <p className="p-2 border-2 bg-emerald-600 text-white rounded-sm mb-2">Sign in to your account</p>
      </Link>
       <Link href="/merchant/listings/new">
      <p className="p-2 border-2 bg-emerald-600 text-white rounded-sm mb-2 ">Manage your listings here</p>
      </Link>
      <Link href="/merchant/workers">
      <p className="p-2 border-2  bg-emerald-600 text-white rounded-sm mb-2 ">Manage your workers here</p>
      </Link>
    </div>
    <div className="w-full max-w-[640px] my-10 mx-auto p-6 font-sans">
      <div className="mb-6">
        <h1 className="text-[28px] font-bold mb-2"> Mandi Merchant Onboarding</h1>
        <p className="text-neutral-500">Register your apple orchard or mandi shop to start listing varieties and tracking workers.</p>
      </div>

     

      {statusMessage && (
        <div
          className={`mb-5 border px-4 py-3 rounded-md ${statusMessage.type === 'success' ? 'border-[#ceead6] bg-[#e6f4ea] text-[#137333]' : 'border-[#fad2cf] bg-[#fce8e6] text-[#c5221f]'}`}
        >
          {statusMessage.text}
        </div>
      )}

      {!createdMerchant ? (
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <label className="block font-semibold mb-1.5">Merchant / Owner Name *</label>
            <input
              type="text"
              name="name"
              required
              placeholder="e.g. Ramesh Negi"
              value={formData.name}
              onChange={handleChange}
              className="w-full p-2.5 rounded-md border border-neutral-300"
            />
          </div>

          <div>
            <label className="block font-semibold mb-1.5">Phone Number (Used for Login) *</label>
            <input
              type="tel"
              name="phone"
              required
              placeholder="e.g. +919816012345"
              value={formData.phone}
              onChange={handleChange}
              className="w-full p-2.5 rounded-md border border-neutral-300"
            />
          </div>

          <div>
            <label className="block font-semibold mb-1.5">Shop / Yard Name *</label>
            <input
              type="text"
              name="shopName"
              required
              placeholder="e.g. Kotkhai Apple Yard"
              value={formData.shopName}
              onChange={handleChange}
              className="w-full p-2.5 rounded-md border border-neutral-300"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold mb-1.5">District (Mandi Market) *</label>
              <select
                name="district"
                value={formData.district}
                onChange={handleChange}
                className="w-full p-2.5 rounded-md border border-neutral-300"
              >
                {districts.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold mb-1.5">Pincode *</label>
              <input
                type="text"
                name="pincode"
                required
                placeholder="e.g. 171202"
                value={formData.pincode}
                onChange={handleChange}
                className="w-full p-2.5 rounded-md border border-neutral-300"
              />
            </div>

          </div>

          <div>
            <label className="block font-semibold mb-1.5">Password *</label>
            <input
              type="password"
              name="password"
              required
              minLength={8}
              autoComplete="new-password"
              placeholder="At least 8 characters"
              value={formData.password}
              onChange={handleChange}
              className="w-full p-2.5 rounded-md border border-neutral-300"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold mb-1.5">State</label>
              <input
                type="text"
                name="state"
                disabled
                value={formData.state}
                className="w-full p-2.5 rounded-md border border-neutral-200 bg-neutral-50"
              />
            </div>

            <div>
              <label className="block font-semibold mb-1.5">Preferred Language</label>
              <select
                name="preferredLang"
                value={formData.preferredLang}
                onChange={handleChange}
                className="w-full p-2.5 rounded-md border border-neutral-300"
              >
                <option value="hi">हिंदी (Hindi)</option>
                <option value="en">English</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block font-semibold mb-1.5" htmlFor="profileImage">Shop / merchant photo</label>
            <input
              id="profileImage"
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleImageChange}
              className="w-full p-2.5 rounded-md border border-neutral-300"
            />
            <p className="mt-1 text-xs text-neutral-500">Optional. PNG, JPEG, or WebP; maximum 5 MB.</p>
            {profileImagePreview && (
              <Image src={profileImagePreview} alt="Selected merchant photo preview" width={112} height={112} unoptimized className="mt-3 h-28 w-28 rounded-lg object-cover" />
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold mb-1.5" htmlFor="latitude">Latitude (optional)</label>
              <input id="latitude" type="number" step="any" name="latitude" value={formData.latitude} onChange={handleChange} placeholder="e.g. 31.1048" className="w-full p-2.5 rounded-md border border-neutral-300" />
            </div>
            <div>
              <label className="block font-semibold mb-1.5" htmlFor="longitude">Longitude (optional)</label>
              <input id="longitude" type="number" step="any" name="longitude" value={formData.longitude} onChange={handleChange} placeholder="e.g. 77.1734" className="w-full p-2.5 rounded-md border border-neutral-300" />
            </div>
          </div>
          
          <button
            type="submit"
            disabled={loading}
            className="cursor-pointer rounded-md border-0 bg-emerald-600 p-3 text-base font-bold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-neutral-400"
          >
            {loading ? 'Creating Profile...' : 'Complete Merchant Onboarding'}
          </button>
        </form>
      ) : (
        <div className="border border-gray-200 rounded-lg p-5 bg-[#f9fafb]">
          <h2 className="text-xl font-bold text-gray-900 mb-2">
            Welcome, {createdMerchant.name}!
          </h2>
          <p className="my-1 mx-0"><strong>Shop:</strong> {createdMerchant.merchant.shopName}</p>
          <p className="my-1 mx-0"><strong>Merchant ID:</strong> <code className="break-all">{createdMerchant.merchant.id}</code></p>
          <p className="my-1 mx-0"><strong>Location:</strong> {createdMerchant.merchant.district}, {createdMerchant.merchant.state}</p>
          {createdMerchant.merchant.profileImageUrl && (
            <Image src={createdMerchant.merchant.profileImageUrl} alt={`${createdMerchant.merchant.shopName} merchant photo`} width={112} height={112} className="mt-3 h-28 w-28 rounded-lg object-cover" />
          )}
          <Link href="/merchant/listings/new">
          <button
          className="mt-4 py-2 px-4 bg-[#1f2937] text-white border-0 rounded-md cursor-pointer">
            Manage Listings
          </button>
          </Link>
          <Link href="/merchant/account" className="mt-4 ml-3 inline-block py-2 px-4 text-emerald-700 underline">
            Sign in to merchant account
          </Link>
          <button
            onClick={() => {
              setCreatedMerchant(null);
              setFormData({
                name: '',
                phone: '',
                password: '',
                shopName: '',
                district: 'Shimla',
                state: 'Himachal Pradesh',
                pincode: '',
                preferredLang: 'hi',
                latitude: '',
                longitude: '',
              });
              setProfileImage(null);
              setProfileImagePreview('');
            }}
            className="mt-4 py-2 px-4 bg-[#1f2937] text-white border-0 rounded-md cursor-pointer"
          >
            Register Another Merchant
          </button>
        </div>
      )}
    </div>
    </>
  );
}
