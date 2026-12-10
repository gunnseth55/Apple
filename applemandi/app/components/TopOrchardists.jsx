'use client';

import Image from 'next/image';
import { useEffect, useState } from 'react';
import Link from 'next/link';
export default function TopOrchardists() {
  const [orchardists, setOrchardists] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function loadOrchardists() {
      try {
        const response = await fetch('/api/merchants/top', { cache: 'no-store' });
        if (!response.ok) throw new Error('Could not load orchardists.');
        const result = await response.json();
        if (active) setOrchardists(result.data ?? []);
      } catch (err) {
        if (active) setError(err.message || 'Could not load orchardists.');
      } finally {
        if (active) setLoading(false);
      }
    }

    loadOrchardists();
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return <p className="text-center text-slate-500">Loading orchardists…</p>;
  }

  if (error) {
    return <p role="status" className="text-center text-red-700">{error}</p>;
  }

  if (orchardists.length === 0) {
    return <p className="text-center text-slate-500">No orchardists have registered yet.</p>;
  }

  return (
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {orchardists.map((merchant) => (
        <>
        <Link  key={merchant.id} href={`/merchant/${merchant.id}`}>
        <article key={merchant.id} className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
          {merchant.profileImageUrl ? (
            <Image
              src={merchant.profileImageUrl}
              alt={`${merchant.shopName} orchard`}
              width={640}
              height={360}
              unoptimized
              className="h-48 w-full object-cover"
            />
          ) : (
            <div className="flex h-48 items-center justify-center bg-emerald-100 text-5xl font-bold text-emerald-800" aria-hidden="true">
              {merchant.shopName?.[0]?.toUpperCase() ?? 'O'}
            </div>
          )}
          <div className="p-5">
            <h3 className="text-lg font-semibold text-slate-900">{merchant.shopName}</h3>
            <p className="mt-1 text-sm text-slate-600">{merchant.district}, {merchant.state}</p>
            <p className="mt-3 text-sm font-medium text-emerald-800">
              {merchant.rating > 0
                ? `${merchant.rating.toFixed(1)} · ${merchant.totalReviews} reviews`
                : 'New orchardist'}
            </p>
          </div>
        </article>
        </Link>
        </>
      ))}
    </div>
  );
}
