'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useEffect, useState } from 'react';

const initialForm = {
  name: '', phone: '', password: '', shopName: '', district: 'Shimla', state: 'Himachal Pradesh',
  pincode: '', preferredLang: 'hi', latitude: '', longitude: '',
};
const districts = ['Shimla', 'Kinnaur', 'Kullu', 'Mandi', 'Chamba', 'Sirmour'];
const inputClass = 'mt-1.5 w-full rounded-xl border border-emerald-950/15 bg-white px-3.5 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-600 focus:ring-4 focus:ring-emerald-100';
const labelClass = 'block text-sm font-semibold text-slate-800';

export default function MerchantOnboarding() {
  const [formData, setFormData] = useState(initialForm);
  const [profileImage, setProfileImage] = useState(null);
  const [profileImagePreview, setProfileImagePreview] = useState('');
  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState(null);
  const [createdMerchant, setCreatedMerchant] = useState(null);

  const handleChange = (event) => setFormData((current) => ({ ...current, [event.target.name]: event.target.value }));

  const handleImageChange = (event) => {
    const file = event.target.files?.[0] ?? null;
    setProfileImage(file);
    setProfileImagePreview(file ? URL.createObjectURL(file) : '');
  };

  useEffect(() => () => {
    if (profileImagePreview) URL.revokeObjectURL(profileImagePreview);
  }, [profileImagePreview]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setStatusMessage(null);
    try {
      const payload = new FormData();
      Object.entries(formData).forEach(([key, value]) => payload.append(key, value));
      if (profileImage) payload.append('profileImage', profileImage);
      const response = await fetch('/api/merchants', { method: 'POST', body: payload });
      const rawText = await response.text();
      let data = {};
      try { data = rawText ? JSON.parse(rawText) : {}; }
      catch { throw new Error(`Server returned status ${response.status}. Please try again.`); }
      if (!response.ok) throw new Error(data.error || 'Registration failed.');
      setStatusMessage({ type: 'success', text: 'Your merchant account is ready.' });
      setCreatedMerchant(data.data);
    } catch (reason) {
      setStatusMessage({ type: 'error', text: reason.message || 'Registration failed.' });
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setCreatedMerchant(null);
    setFormData(initialForm);
    setProfileImage(null);
    setProfileImagePreview('');
    setStatusMessage(null);
  };

  return (
    <main className="min-h-screen bg-[#f3f7f0] px-4 py-5 sm:px-6 sm:py-8">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href="/" className="inline-flex rounded-full border border-emerald-200 bg-white px-4 py-2 text-xs font-bold tracking-[0.16em] text-emerald-900 transition hover:border-emerald-400 hover:bg-emerald-50">HOME</Link>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
            <span className="text-slate-600">Already a merchant?</span>
            <Link href="/merchant/account" className="font-semibold text-emerald-800 underline decoration-emerald-300 underline-offset-4 hover:text-emerald-950">Sign in</Link>
            <Link href="/merchant/listings/new" className="hidden font-medium text-slate-600 hover:text-emerald-800 sm:inline">Manage listings</Link>
            <Link href="/merchant/workers" className="hidden font-medium text-slate-600 hover:text-emerald-800 sm:inline">Workers</Link>
          </div>
        </div>

        <header className="relative isolate mt-6 overflow-hidden rounded-3xl border border-emerald-900/10 bg-gradient-to-br from-emerald-100 via-lime-50 to-white px-6 py-8 shadow-sm sm:px-10 sm:py-10">
          <div className="pointer-events-none absolute -right-10 -top-20 z-0 h-64 w-64 rounded-full bg-lime-200/40 blur-3xl" />
          <div className="relative z-10 max-w-3xl">
            <p className="inline-flex rounded-full border border-emerald-800/10 bg-white/70 px-3 py-1 text-xs font-bold uppercase tracking-[0.18em] text-emerald-800">For orchardists and mandi shops</p>
            <h1 className="mt-4 text-3xl font-bold tracking-tight text-emerald-950 sm:text-4xl">Bring your harvest to AppleMandi.</h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-emerald-950/70 sm:text-base sm:leading-7">Create your merchant profile to share your apples with buyers and manage your shop in one place.</p>
          </div>
        </header>

        <div className="mx-auto mt-6 grid max-w-5xl gap-6 lg:grid-cols-[minmax(0,1fr)_18rem] lg:items-start">
          <section className="rounded-3xl border border-emerald-900/10 bg-white p-5 shadow-[0_12px_40px_-32px_rgba(6,78,59,0.5)] sm:p-8">
            <div className="mb-6">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-700">Merchant registration</p>
              <h2 className="mt-2 text-2xl font-bold text-slate-900">Set up your shop</h2>
              <p className="mt-1 text-sm text-slate-600">Fields marked with * are required.</p>
            </div>

            {statusMessage && <div role={statusMessage.type === 'error' ? 'alert' : 'status'} className={`mb-5 rounded-xl border px-4 py-3 text-sm ${statusMessage.type === 'success' ? 'border-emerald-200 bg-emerald-50 text-emerald-900' : 'border-red-200 bg-red-50 text-red-800'}`}>{statusMessage.text}</div>}

            {!createdMerchant ? (
              <form onSubmit={handleSubmit} className="space-y-6">
                <fieldset className="grid gap-4 border-0 p-0 sm:grid-cols-2">
                  <legend className="mb-3 w-full border-b border-emerald-900/10 pb-2 text-sm font-bold text-emerald-950">Your account</legend>
                  <label className={labelClass}>Merchant / owner name *<input type="text" name="name" required autoComplete="name" placeholder="e.g. Ramesh Negi" value={formData.name} onChange={handleChange} className={inputClass} /></label>
                  <label className={labelClass}>Phone number *<input type="tel" name="phone" required autoComplete="tel" placeholder="Used for sign in" value={formData.phone} onChange={handleChange} className={inputClass} /></label>
                  <label className={`${labelClass} sm:col-span-2`}>Password *<input type="password" name="password" required minLength={8} autoComplete="new-password" placeholder="At least 8 characters" value={formData.password} onChange={handleChange} className={inputClass} /><span className="mt-1 block text-xs font-normal text-slate-500">Use at least 8 characters for your merchant account.</span></label>
                </fieldset>

                <fieldset className="grid gap-4 border-0 p-0 sm:grid-cols-2">
                  <legend className="mb-3 w-full border-b border-emerald-900/10 pb-2 text-sm font-bold text-emerald-950">Shop details</legend>
                  <label className={`${labelClass} sm:col-span-2`}>Shop / orchard name *<input type="text" name="shopName" required placeholder="e.g. Kotkhai Apple Yard" value={formData.shopName} onChange={handleChange} className={inputClass} /></label>
                  <label className={labelClass}>District *<select name="district" value={formData.district} onChange={handleChange} className={inputClass}>{districts.map((district) => <option key={district} value={district}>{district}</option>)}</select></label>
                  <label className={labelClass}>Pincode *<input type="text" name="pincode" required inputMode="numeric" placeholder="e.g. 171202" value={formData.pincode} onChange={handleChange} className={inputClass} /></label>
                  <label className={labelClass}>State<input type="text" name="state" disabled value={formData.state} className={`${inputClass} cursor-not-allowed bg-slate-50 text-slate-500`} /></label>
                  <label className={labelClass}>Preferred language<select name="preferredLang" value={formData.preferredLang} onChange={handleChange} className={inputClass}><option value="hi">हिन्दी (Hindi)</option><option value="en">English</option></select></label>
                </fieldset>

                <fieldset className="grid gap-4 border-0 p-0 sm:grid-cols-2">
                  <legend className="mb-3 w-full border-b border-emerald-900/10 pb-2 text-sm font-bold text-emerald-950">Shop profile <span className="font-normal text-slate-500">(optional)</span></legend>
                  <label className={`${labelClass} sm:col-span-2`}>Shop photo<input id="profileImage" type="file" accept="image/png,image/jpeg,image/webp" onChange={handleImageChange} className={`${inputClass} file:mr-3 file:rounded-lg file:border-0 file:bg-emerald-100 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-emerald-900`} /><span className="mt-1 block text-xs font-normal text-slate-500">PNG, JPEG, or WebP; maximum 5 MB.</span>{profileImagePreview && <Image src={profileImagePreview} alt="Selected merchant photo preview" width={112} height={112} unoptimized className="mt-3 h-28 w-28 rounded-2xl border border-emerald-100 object-cover" />}</label>
                  <label className={labelClass}>Latitude<input type="number" step="any" name="latitude" value={formData.latitude} onChange={handleChange} placeholder="e.g. 31.1048" className={inputClass} /></label>
                  <label className={labelClass}>Longitude<input type="number" step="any" name="longitude" value={formData.longitude} onChange={handleChange} placeholder="e.g. 77.1734" className={inputClass} /></label>
                </fieldset>

                <button type="submit" disabled={loading} className="w-full rounded-xl bg-emerald-800 px-5 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-900 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-emerald-200 disabled:cursor-not-allowed disabled:opacity-60">{loading ? 'Creating your account…' : 'Create merchant account'}</button>
              </form>
            ) : (
              <div className="rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50 to-lime-50 p-5 sm:p-7">
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-700">Registration complete</p>
                <h2 className="mt-2 text-2xl font-bold text-emerald-950">Welcome, {createdMerchant.name}!</h2>
                <div className="mt-4 space-y-2 text-sm text-slate-700"><p><strong>Shop:</strong> {createdMerchant.merchant.shopName}</p><p><strong>Merchant ID:</strong> <code className="break-all rounded bg-white/80 px-1.5 py-0.5">{createdMerchant.merchant.id}</code></p><p><strong>Location:</strong> {createdMerchant.merchant.district}, {createdMerchant.merchant.state}</p></div>
                {createdMerchant.merchant.profileImageUrl && <Image src={createdMerchant.merchant.profileImageUrl} alt={`${createdMerchant.merchant.shopName} merchant photo`} width={112} height={112} className="mt-4 h-28 w-28 rounded-2xl object-cover" />}
                <div className="mt-6 flex flex-wrap gap-3"><Link href="/merchant/listings/new" className="rounded-xl bg-emerald-800 px-4 py-3 text-sm font-bold text-white hover:bg-emerald-900">Manage listings</Link><Link href="/merchant/account" className="rounded-xl border border-emerald-800/20 bg-white px-4 py-3 text-sm font-semibold text-emerald-900 hover:bg-emerald-50">Merchant account</Link><button type="button" onClick={resetForm} className="rounded-xl px-3 py-3 text-sm font-semibold text-slate-600 hover:bg-white/70">Register another merchant</button></div>
              </div>
            )}
          </section>

          <aside className="rounded-2xl border border-emerald-900/10 bg-gradient-to-br from-lime-50 to-emerald-100/70 p-5 sm:p-6">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-800">A good place to start</p>
            <h2 className="mt-2 text-lg font-bold text-emerald-950">Your shop, ready to grow.</h2>
            <p className="mt-2 text-sm leading-6 text-emerald-950/70">After signing up, add your available apple varieties and manage your merchant profile from your dashboard.</p>
            <div className="mt-5 space-y-3 text-sm text-emerald-950"><p className="flex gap-2"><span className="font-bold text-emerald-700">01</span> Create your merchant profile</p><p className="flex gap-2"><span className="font-bold text-emerald-700">02</span> Add your shop listings</p><p className="flex gap-2"><span className="font-bold text-emerald-700">03</span> Connect with buyers</p></div>
          </aside>
        </div>
      </div>
    </main>
  );
}
