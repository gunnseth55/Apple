'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';

const initialProfile = {
  name: '', phone: '', shopName: '', district: '', state: 'Himachal Pradesh', pincode: '',
  preferredLang: 'hi', latitude: '', longitude: '',
};

export default function MerchantAccountPage() {
  const [profile, setProfile] = useState(initialProfile);
  const [dashboard, setDashboard] = useState({ listings: [], reviews: [], orders: [], ordersAvailable: true });
  const [signedIn, setSignedIn] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [password, setPassword] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [profileImage, setProfileImage] = useState(null);

  const loadProfile = async () => {
    const response = await fetch('/api/merchant/account', { cache: 'no-store' });
    if (response.ok) {
      const result = await response.json();
      setProfile({ ...initialProfile, ...result.data, latitude: result.data.latitude ?? '', longitude: result.data.longitude ?? '' });
      setDashboard({
        listings: result.data.listings ?? [],
        reviews: result.data.reviews ?? [],
        orders: result.data.orders ?? [],
        ordersAvailable: Boolean(result.data.ordersAvailable),
      });
      setSignedIn(true);
    } else {
      setSignedIn(false);
    }
    setLoading(false);
  };

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      loadProfile().catch(() => { setError('Could not reach the account service.'); setLoading(false); });
    }, 0);
    return () => window.clearTimeout(timeout);
  }, []);

  const handleLogin = async (event) => {
    event.preventDefault();
    setBusy(true); setError('');
    try {
      const response = await fetch('/api/merchant/login', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: profile.phone, password }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Sign in failed.');
      setPassword('');
      await loadProfile();
    } catch (reason) { setError(reason.message); }
    finally { setBusy(false); }
  };

  const handleSave = async (event) => {
    event.preventDefault();
    setBusy(true); setError(''); setMessage('');
    try {
      const payload = new FormData();
      for (const key of ['name', 'phone', 'shopName', 'district', 'state', 'pincode', 'preferredLang', 'latitude', 'longitude']) {
        payload.append(key, profile[key] ?? '');
      }
      if (profileImage) payload.append('profileImage', profileImage);
      if (currentPassword || newPassword) {
        payload.append('currentPassword', currentPassword);
        payload.append('newPassword', newPassword);
      }
      const response = await fetch('/api/merchant/account', { method: 'PATCH', body: payload });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not save changes.');
      setCurrentPassword(''); setNewPassword(''); setProfileImage(null);
      setMessage('Your profile has been updated.');
      await loadProfile();
    } catch (reason) { setError(reason.message); }
    finally { setBusy(false); }
  };

  const handleLogout = async () => {
    await fetch('/api/merchant/login', { method: 'DELETE' });
    setSignedIn(false); setProfile(initialProfile); setMessage(''); setError('');
  };

  const update = (event) => setProfile((current) => ({ ...current, [event.target.name]: event.target.value }));

  const updateOrder = async (orderId, status) => {
    setBusy(true); setError('');
    try {
      const response = await fetch('/api/merchant/orders', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ orderId, status }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not update order.');
      setDashboard((current) => ({ ...current, orders: current.orders.map((order) => order.id === orderId ? result.data : order) }));
      if (status === 'REJECTED') await loadProfile();
    } catch (reason) { setError(reason.message); }
    finally { setBusy(false); }
  };

  return (
    <main className="min-h-screen bg-[#f3f7f0] px-4 py-5 sm:px-6 sm:py-8">
      <div className="mx-auto max-w-6xl">
      <Link href="/" className="inline-flex rounded-full border border-emerald-200 bg-white px-4 py-2 text-xs font-bold tracking-[0.16em] text-emerald-900 transition hover:border-emerald-400 hover:bg-emerald-50">HOME</Link>
      <div className="relative mt-6 overflow-hidden rounded-3xl border border-emerald-900/10 bg-white p-5 shadow-sm sm:p-8">
        <div className="pointer-events-none absolute -right-12 -top-24 h-64 w-64 rounded-full bg-lime-100/80 blur-3xl" />
        <div className="relative">
        <p className="inline-flex rounded-full border border-emerald-800/10 bg-emerald-50 px-3 py-1 text-xs font-bold uppercase tracking-[0.18em] text-emerald-800">Merchant portal</p>
        <h1 className="mt-3 text-3xl font-bold tracking-tight text-emerald-950">{signedIn ? `Welcome, ${profile.name}` : 'Merchant sign in'}</h1>
        <p className="mt-2 text-slate-600">Sign in to manage your merchant profile separately from the marketplace.</p>

        {error && <p role="alert" className="mt-5 rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}
        {!signedIn && error.includes('Complete merchant setup') && <Link href="/onboarding" className="mt-3 inline-block text-sm font-semibold text-emerald-700 underline">Restore your shop profile</Link>}
        {message && <p role="status" className="mt-5 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">{message}</p>}

        {loading ? <p className="mt-7 text-slate-500">Loading your accountâ€¦</p> : signedIn ? (
          <>
            <section className="mt-7" aria-label="Merchant dashboard">
              <div className="flex flex-wrap items-end justify-between gap-3 rounded-2xl border border-emerald-900/10 bg-gradient-to-br from-emerald-100 via-lime-50 to-white p-5 text-emerald-950 sm:p-6">
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-emerald-800">Merchant dashboard</p>
                  <h2 className="mt-2 text-xl font-semibold">{profile.shopName}</h2>
                  <p className="mt-1 text-sm text-emerald-950/70">{profile.district}, {profile.state}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link href="#my-listings" className="rounded-xl border border-emerald-900/15 bg-white/70 px-4 py-2.5 text-sm font-semibold text-emerald-950 hover:bg-white">Manage listings</Link>
                  <Link href="/merchant/listings/new" className="rounded-xl bg-emerald-800 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-900">Add listing</Link>
                  <button type="button" onClick={handleLogout} className="rounded-xl border border-emerald-900/15 px-4 py-2.5 text-sm font-semibold text-emerald-950 hover:bg-white/70">Sign out</button>
                </div>
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-emerald-900/10 bg-gradient-to-b from-white to-emerald-50/70 p-4"><p className="text-sm text-slate-500">Your listings</p><p className="mt-1 text-2xl font-bold text-emerald-950">{dashboard.listings.length}</p></div>
                <div className="rounded-xl border border-emerald-900/10 bg-gradient-to-b from-white to-lime-50/70 p-4"><p className="text-sm text-slate-500">Reviews</p><p className="mt-1 text-2xl font-bold text-emerald-950">{dashboard.reviews.length}</p></div>
                <div className="rounded-xl border border-emerald-900/10 bg-gradient-to-b from-white to-emerald-50/70 p-4"><p className="text-sm text-slate-500">Purchase requests</p><p className="mt-1 text-2xl font-bold text-emerald-950">{dashboard.orders.length}</p></div>
              </div>

              <section id="my-listings" className="mt-6 scroll-mt-6">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-lg font-semibold text-slate-900">Your listings</h2>
                  <Link href="/merchant/listings/new" className="text-sm font-semibold text-emerald-700 hover:underline">+ Add listing</Link>
                </div>
                {dashboard.listings.length ? (
                  <div className="mt-3 space-y-3">
                    {dashboard.listings.map((listing) => (
                      <article key={listing.id} className="rounded-xl border border-slate-200 p-4">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <h3 className="font-semibold text-slate-900">{listing.variety}</h3>
                            <p className="mt-1 text-sm text-slate-500">{listing.market || 'Market not specified'}{listing.grade ? ` Â· Grade ${listing.grade}` : ''}</p>
                          </div>
                          <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">{listing.status}</span>
                        </div>
                        <p className="mt-3 text-sm text-slate-700">{Number(listing.quantity).toLocaleString('en-IN')} {listing.unit} Â· â‚¹{Number(listing.askingPricePerUnit).toLocaleString('en-IN')} / {listing.unit}</p>
                      </article>
                    ))}
                  </div>
                ) : <p className="mt-3 rounded-xl bg-slate-50 p-4 text-sm text-slate-500">You havenâ€™t added any listings yet.</p>}
              </section>

              <section className="mt-6">
                <h2 className="text-lg font-semibold text-slate-900">Recent reviews</h2>
                {dashboard.reviews.length ? (
                  <div className="mt-3 space-y-3">
                    {dashboard.reviews.map((review) => (
                      <article key={review.id} className="rounded-xl border border-slate-200 p-4">
                        <div className="flex flex-wrap justify-between gap-2"><h3 className="font-semibold text-slate-900">{review.reviewerName}</h3><span className="text-sm font-semibold text-amber-700">{review.rating}/5</span></div>
                        <p className="mt-2 text-sm leading-6 text-slate-600">{review.comment}</p>
                      </article>
                    ))}
                  </div>
                ) : <p className="mt-3 rounded-xl bg-slate-50 p-4 text-sm text-slate-500">No reviews have been posted for your shop yet.</p>}
              </section>

              <section className="mt-6" id="orders">
                <h2 className="text-lg font-semibold text-slate-900">Purchase requests</h2>
                <p className="mt-1 text-sm text-slate-500">Contact buyers to confirm payment and delivery directly.</p>
                {dashboard.orders.length ? <div className="mt-3 space-y-3">{dashboard.orders.map((order) => (
                  <article key={order.id} className="rounded-xl border border-slate-200 p-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div><h3 className="font-semibold text-slate-900">{order.variety} &#183; {Number(order.quantity).toLocaleString('en-IN')} {order.unit}</h3><p className="mt-1 text-sm text-slate-600">Buyer: {order.buyerName} &#183; <a className="font-semibold text-emerald-700 underline" href={`tel:${order.buyerPhone}`}>{order.buyerPhone}</a></p><p className="mt-1 text-sm text-slate-500">&#8377;{Number(order.totalPrice).toLocaleString('en-IN')} &#183; {new Date(order.createdAt).toLocaleString('en-IN')} &#183; Ref {order.id}</p>{order.buyerNote && <p className="mt-2 text-sm text-slate-600">Note: {order.buyerNote}</p>}</div>
                      <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-900">{order.status}</span>
                    </div>
                    {order.status === 'PENDING' && <div className="mt-3 flex gap-2"><button disabled={busy} onClick={() => updateOrder(order.id, 'ACCEPTED')} className="rounded-xl bg-emerald-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-60">Accept</button><button disabled={busy} onClick={() => updateOrder(order.id, 'REJECTED')} className="rounded-xl border border-red-300 px-3 py-2 text-sm font-semibold text-red-700 disabled:opacity-60">Reject</button></div>}
                    {order.status === 'ACCEPTED' && <button disabled={busy} onClick={() => updateOrder(order.id, 'COMPLETED')} className="mt-3 rounded-xl bg-slate-800 px-3 py-2 text-sm font-semibold text-white disabled:opacity-60">Mark complete</button>}
                  </article>
                ))}</div> : <p className="mt-3 rounded-xl bg-slate-50 p-4 text-sm text-slate-500">No purchase requests yet.</p>}
              </section>
            </section>

            <h2 className="mt-8 text-lg font-semibold text-slate-900">Edit profile</h2>
            <form onSubmit={handleSave} className="mt-7 grid gap-4 sm:grid-cols-2">
              <label className="text-sm font-medium text-slate-700">Owner name
                <input className="mt-1 w-full rounded-xl border border-emerald-950/15 p-3" name="name" required value={profile.name} onChange={update} />
              </label>
              <label className="text-sm font-medium text-slate-700">Login phone
                <input className="mt-1 w-full rounded-xl border border-emerald-950/15 p-3" name="phone" type="tel" required value={profile.phone} onChange={update} />
              </label>
              <label className="text-sm font-medium text-slate-700 sm:col-span-2">Shop / orchard name
                <input className="mt-1 w-full rounded-xl border border-emerald-950/15 p-3" name="shopName" required value={profile.shopName} onChange={update} />
              </label>
              <label className="text-sm font-medium text-slate-700">District
                <input className="mt-1 w-full rounded-xl border border-emerald-950/15 p-3" name="district" required value={profile.district} onChange={update} />
              </label>
              <label className="text-sm font-medium text-slate-700">State
                <input className="mt-1 w-full rounded-xl border border-emerald-950/15 p-3" name="state" required value={profile.state} onChange={update} />
              </label>
              <label className="text-sm font-medium text-slate-700">Pincode
                <input className="mt-1 w-full rounded-xl border border-emerald-950/15 p-3" name="pincode" required value={profile.pincode} onChange={update} />
              </label>
              <label className="text-sm font-medium text-slate-700">Preferred language
                <select className="mt-1 w-full rounded-xl border border-emerald-950/15 p-3" name="preferredLang" value={profile.preferredLang} onChange={update}>
                  <option value="hi">Hindi</option><option value="en">English</option>
                </select>
              </label>
              <label className="text-sm font-medium text-slate-700">Latitude (optional)
                <input className="mt-1 w-full rounded-xl border border-emerald-950/15 p-3" name="latitude" type="number" step="any" value={profile.latitude} onChange={update} />
              </label>
              <label className="text-sm font-medium text-slate-700">Longitude (optional)
                <input className="mt-1 w-full rounded-xl border border-emerald-950/15 p-3" name="longitude" type="number" step="any" value={profile.longitude} onChange={update} />
              </label>
              <label className="text-sm font-medium text-slate-700 sm:col-span-2">Shop photo (PNG, JPEG, or WebP; max 5 MB)
                <input className="mt-1 block w-full rounded-xl border border-emerald-950/15 p-3" type="file" accept="image/png,image/jpeg,image/webp" onChange={(event) => setProfileImage(event.target.files?.[0] ?? null)} />
              </label>
              <div className="rounded-xl bg-slate-50 p-4 sm:col-span-2">
                <h2 className="font-semibold text-slate-900">Change password</h2>
                <p className="mt-1 text-xs text-slate-500">Leave both fields blank to keep your current password.</p>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <input className="rounded-xl border border-emerald-950/15 p-3" type="password" autoComplete="current-password" placeholder="Current password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} />
                  <input className="rounded-xl border border-emerald-950/15 p-3" type="password" minLength={8} autoComplete="new-password" placeholder="New password (8+ characters)" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} />
                </div>
              </div>
              <div className="flex flex-wrap gap-3 sm:col-span-2">
                <button disabled={busy} className="rounded-xl bg-emerald-700 px-5 py-3 font-semibold text-white hover:bg-emerald-800 disabled:opacity-60">{busy ? 'Savingâ€¦' : 'Save profile'}</button>
                <button type="button" onClick={handleLogout} className="rounded-xl border border-emerald-950/15 px-5 py-3 font-semibold text-slate-700 hover:bg-slate-50">Sign out</button>
              </div>
            </form>
          </>
        ) : (
          <form onSubmit={handleLogin} className="mt-7 grid gap-4">
            <label className="text-sm font-medium text-slate-700">Phone number
              <input className="mt-1 w-full rounded-xl border border-emerald-950/15 p-3" name="phone" type="tel" autoComplete="username" required value={profile.phone} onChange={update} />
            </label>
            <label className="text-sm font-medium text-slate-700">Password
              <input className="mt-1 w-full rounded-xl border border-emerald-950/15 p-3" type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} />
            </label>
            <button disabled={busy} className="rounded-xl bg-emerald-700 px-5 py-3 font-semibold text-white hover:bg-emerald-800 disabled:opacity-60">{busy ? 'Signing inâ€¦' : 'Sign in'}</button>
            <p className="text-sm text-slate-500">New merchant? <Link className="font-semibold text-emerald-700 hover:underline" href="/onboarding">Create an account</Link></p>
          </form>
        )}
        </div>
      </div>
      </div>
    </main>
  );
}
