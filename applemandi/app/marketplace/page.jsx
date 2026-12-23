'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';

export default function MarketplacePage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [merchants, setMerchants] = useState([]);

  useEffect(() => {
    let active = true;
    async function loadMerchants() {
      try {
        const response = await fetch('/api/merchants', { cache: 'no-store' });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || 'Could not load merchants.');
        if (active) setMerchants(result.data ?? []);
      } catch (reason) {
        if (active) setError(reason.message || 'Could not load merchants.');
      } finally {
        if (active) setLoading(false);
      }
    }
    loadMerchants();
    return () => { active = false; };
  }, []);

  return (
    <main className="min-h-screen bg-[#f3f7f0]">
      <div className="mx-auto max-w-7xl px-5 py-7 sm:px-8 lg:px-10">
        <Link href="/" className="inline-flex rounded-full border border-emerald-200 bg-white px-4 py-2 text-xs font-bold tracking-[0.16em] text-emerald-900 transition hover:border-emerald-400 hover:bg-emerald-50">HOME</Link>

        <header className="relative isolate my-10 overflow-hidden rounded-3xl border border-emerald-900/10 bg-gradient-to-br from-emerald-100 via-lime-50 to-white px-6 py-10 shadow-sm sm:my-12 sm:px-10 sm:py-14">
          <div className="pointer-events-none absolute -right-10 -top-16 z-0 h-64 w-64 rounded-full bg-lime-200/40 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 right-1/4 z-0 h-52 w-52 rounded-full bg-emerald-200/40 blur-3xl" />
          <div className="relative z-10 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div className="max-w-2xl">
              <p className="inline-flex rounded-full border border-emerald-800/10 bg-white/70 px-3 py-1 text-xs font-bold uppercase tracking-[0.18em] text-emerald-800">AppleMandi marketplace</p>
              <h1 className="mt-4 text-4xl font-bold tracking-tight text-emerald-950 sm:text-5xl">Meet the people behind the harvest.</h1>
              <p className="mt-4 max-w-xl text-base leading-7 text-emerald-950/70">Browse local orchardists, get to know their shops, and find apples grown across Himachal Pradesh.</p>
            </div>
            {!loading && !error && <p className="w-fit rounded-2xl border border-emerald-900/10 bg-white/75 px-4 py-3 text-sm font-semibold text-emerald-950 shadow-sm">{merchants.length} {merchants.length === 1 ? 'merchant' : 'merchants'} to explore</p>}
          </div>
        </header>

        {loading ? (
          <section aria-label="Loading merchants" className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((item) => <div key={item} className="overflow-hidden rounded-2xl border border-emerald-950/5 bg-white"><div className="h-56 animate-pulse bg-emerald-100" /><div className="space-y-3 p-5"><div className="h-5 w-2/3 animate-pulse rounded bg-slate-100" /><div className="h-4 w-1/2 animate-pulse rounded bg-slate-100" /></div></div>)}
          </section>
        ) : error ? (
          <section role="alert" className="rounded-2xl border border-red-200 bg-white p-7">
            <h2 className="text-lg font-semibold text-slate-900">We couldn’t load the orchardists</h2>
            <p className="mt-2 text-sm text-slate-600">{error}</p>
          </section>
        ) : merchants.length === 0 ? (
          <section className="rounded-2xl border border-emerald-950/10 bg-white px-6 py-12 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-lime-100 text-2xl" aria-hidden="true">🍎</div>
            <h2 className="mt-4 text-xl font-semibold text-slate-900">The marketplace is growing</h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-600">No merchants have registered yet. Check back soon to meet local orchardists.</p>
          </section>
        ) : (
          <section aria-label="Local merchants" className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {merchants.map((merchant) => (
              <Link key={merchant.id} href={`/merchant/${merchant.id}`} className="group flex h-full flex-col overflow-hidden rounded-2xl border border-emerald-900/10 bg-gradient-to-b from-white to-emerald-50/70 shadow-[0_8px_30px_-24px_rgba(6,78,59,0.45)] transition duration-200 hover:-translate-y-1 hover:border-emerald-700/30 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:ring-offset-2">
                <div className="relative h-56 overflow-hidden bg-emerald-100">
                  {merchant.profileImageUrl ? (
                    <Image src={merchant.profileImageUrl} alt={`${merchant.shopName} orchard`} fill unoptimized sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw" className="object-cover transition duration-500 group-hover:scale-[1.03]" />
                  ) : (
                    <div className="flex h-full items-center justify-center bg-gradient-to-br from-lime-100 via-emerald-100 to-emerald-200 text-6xl font-semibold text-emerald-800" aria-hidden="true">{merchant.shopName?.[0]?.toUpperCase() ?? 'O'}</div>
                  )}
                  <span className="absolute bottom-3 left-3 rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-emerald-950 shadow-sm">Local orchardist</span>
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="text-xl font-bold leading-snug text-slate-900 group-hover:text-emerald-800">{merchant.shopName}</h2>
                    <span className="shrink-0 rounded-full bg-lime-100 px-2.5 py-1 text-xs font-semibold text-emerald-950">{merchant.rating > 0 ? `★ ${Number(merchant.rating).toFixed(1)}` : 'New'}</span>
                  </div>
                  <p className="mt-2 text-sm text-slate-600">{[merchant.district, merchant.state].filter(Boolean).join(', ') || 'Himachal Pradesh'}</p>
                  <div className="mt-5 flex items-center justify-between gap-3 border-t border-emerald-900/10 pt-4">
                    <span className="text-xs text-slate-500">{merchant.totalReviews ? `${merchant.totalReviews} ${merchant.totalReviews === 1 ? 'review' : 'reviews'}` : 'Be among the first to review'}</span>
                    <span className="text-sm font-semibold text-emerald-800">Visit shop <span aria-hidden="true">→</span></span>
                  </div>
                </div>
              </Link>
            ))}
          </section>
        )}
      </div>
    </main>
  );
}
