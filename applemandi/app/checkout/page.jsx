'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';

function CheckoutForm() {
  const searchParams = useSearchParams();
  const listingId = searchParams.get('listingId');
  const [listing, setListing] = useState(null);
  const [form, setForm] = useState({ buyerName: '', buyerPhone: '', quantity: '1', buyerNote: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [order, setOrder] = useState(null);

  useEffect(() => {
    if (!listingId) return;
    fetch(`/api/listings/${encodeURIComponent(listingId)}`, { cache: 'no-store' })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || 'Could not load listing.');
        setListing(result.data);
      })
      .catch((reason) => setError(reason.message));
  }, [listingId]);

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true); setError('');
    try {
      const response = await fetch('/api/orders', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, listingId, quantity: Number(form.quantity) }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not submit request.');
      setOrder(result.data.order);
    } catch (reason) { setError(reason.message); }
    finally { setBusy(false); }
  };

  const total = listing ? Number(form.quantity || 0) * Number(listing.askingPricePerUnit) : 0;
  return (
    <main className="mx-auto max-w-2xl px-5 py-10">
      <Link href="/" className="text-sm font-semibold text-emerald-700 hover:underline">HOME</Link>
      <section className="mt-5 rounded-3xl border border-emerald-100 bg-white p-6 shadow-xl sm:p-9">
        <p className="text-sm font-semibold uppercase tracking-widest text-emerald-700">Purchase request</p>
        <h1 className="mt-2 text-3xl font-bold text-slate-900">Request this produce</h1>
        {error && <p role="alert" className="mt-5 rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>}
        {order ? (
          <div role="status" className="mt-6 rounded-2xl bg-emerald-50 p-5 text-emerald-950">
            <h2 className="text-xl font-bold">Request sent to {listing?.merchant?.shopName}</h2>
            <p className="mt-2 text-sm">Reference: {order.id}. Call the merchant to confirm availability, final quantity and price, payment, and delivery.</p>
            {listing?.merchant?.userId?.phone && <a href={`tel:${listing.merchant.userId.phone}`} className="mt-4 inline-flex rounded-xl bg-emerald-800 px-4 py-3 text-sm font-bold text-white hover:bg-emerald-900">Call {listing.merchant.shopName} · {listing.merchant.userId.phone}</a>}
            <Link href="/marketplace" className="mt-4 inline-block font-semibold text-emerald-800 underline">Return to marketplace</Link>
          </div>
        ) : listing ? (
          <>
            <div className="mt-5 rounded-xl bg-slate-50 p-4">
              <h2 className="font-semibold text-slate-900">{listing.variety} · {listing.merchant.shopName}</h2>
              <p className="mt-1 text-sm text-slate-600">{listing.market || listing.merchant.district} {listing.grade ? `· Grade ${listing.grade}` : ''}</p>
              <p className="mt-2 font-bold text-emerald-800">₹{Number(listing.askingPricePerUnit).toLocaleString('en-IN')} / {listing.unit} · {Number(listing.quantity).toLocaleString('en-IN')} available</p>
            </div>
            <form onSubmit={submit} className="mt-5 grid gap-4">
              <label className="text-sm font-medium text-slate-700">Your name<input required maxLength={100} className="mt-1 w-full rounded-lg border border-slate-300 p-3" value={form.buyerName} onChange={(e) => setForm({ ...form, buyerName: e.target.value })} /></label>
              <label className="text-sm font-medium text-slate-700">Phone number<input required type="tel" className="mt-1 w-full rounded-lg border border-slate-300 p-3" value={form.buyerPhone} onChange={(e) => setForm({ ...form, buyerPhone: e.target.value })} /></label>
              <label className="text-sm font-medium text-slate-700">Quantity ({listing.unit})<input required type="number" min="0.01" step="any" max={listing.quantity} className="mt-1 w-full rounded-lg border border-slate-300 p-3" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} /></label>
              <label className="text-sm font-medium text-slate-700">Note to merchant (optional)<textarea maxLength={1000} rows={3} className="mt-1 w-full rounded-lg border border-slate-300 p-3" value={form.buyerNote} onChange={(e) => setForm({ ...form, buyerNote: e.target.value })} /></label>
              <p className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-950">Estimated request total: <strong>₹{total.toLocaleString('en-IN')}</strong>. Call the merchant to confirm the final price, quantity, payment, and delivery. No online payment is processed.</p>
              <button disabled={busy} className="rounded-lg bg-emerald-700 px-5 py-3 font-semibold text-white hover:bg-emerald-800 disabled:opacity-60">{busy ? 'Sending request…' : 'Send purchase request'}</button>
            </form>
          </>
        ) : !error ? <p className="mt-6 text-slate-500">Loading listing…</p> : null}
      </section>
    </main>
  );
}

export default function CheckoutPage() {
  return <Suspense fallback={<main className="p-10 text-slate-500">Loading checkout…</main>}><CheckoutForm /></Suspense>;
}
