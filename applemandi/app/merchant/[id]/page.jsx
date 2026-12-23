'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';

function RatingStars({ rating, totalReviews }) {
  const average = Number(rating) || 0;

  if (!totalReviews) {
    return <p className="mt-3 text-sm text-emerald-100">No reviews yet</p>;
  }

  return (
    <div
      className="mt-3 flex items-center gap-2"
      role="img"
      aria-label={'Average rating ' + average.toFixed(1) + ' out of 5 from ' + totalReviews + ' reviews'}
    >
      <span className="flex text-2xl leading-none" aria-hidden="true">
        {Array.from({ length: 5 }, (_, index) => {
          const fill = Math.max(0, Math.min(100, (average - index) * 100));
          return (
            <span
              key={index}
              style={{
                backgroundImage: 'linear-gradient(90deg, #fbbf24 ' + fill + '%, #64748b ' + fill + '%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}
            >
              ★
            </span>
          );
        })}
      </span>
      <span className="text-sm text-emerald-100">{totalReviews} {totalReviews === 1 ? 'review' : 'reviews'}</span>
    </div>
  );
}

export default function MerchantPage() {
  const { id } = useParams();
  const [merchant, setMerchant] = useState(null);
  const [listings, setListings] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [reviewerName, setReviewerName] = useState('');
  const [rating, setRating] = useState('5');
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewMessage, setReviewMessage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function loadMerchant() {
      try {
        const response = await fetch('/api/merchants/' + id, { cache: 'no-store' });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || 'Could not load merchant.');
        if (active) {
          setMerchant(result.data.merchant);
          setListings(result.data.listings ?? []);
          setReviews(result.data.reviews ?? []);
        }
      } catch (reason) {
        if (active) setError(reason.message || 'Could not load merchant.');
      } finally {
        if (active) setLoading(false);
      }
    }

    if (id) loadMerchant();
    return () => { active = false; };
  }, [id]);

  const handleReviewSubmit = async (event) => {
    event.preventDefault();
    setSubmittingReview(true);
    setReviewMessage(null);
    try {
      const response = await fetch('/api/review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ merchantId: id, reviewerName, rating: Number(rating), comment }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not submit your review.');
      setReviews((current) => [result.data.review, ...current].slice(0, 20));
      setMerchant((current) => ({ ...current, rating: result.data.rating, totalReviews: result.data.totalReviews }));
      setReviewerName('');
      setRating('5');
      setComment('');
      setReviewMessage({ type: 'success', text: 'Thank you. Your review has been added.' });
    } catch (reason) {
      setReviewMessage({ type: 'error', text: reason.message || 'Could not submit your review.' });
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) return <main className="min-h-screen bg-[#f3f7f0] px-5 py-8"><div className="mx-auto max-w-6xl"><Link href="/" className="text-xs font-bold tracking-[0.16em] text-emerald-900">HOME</Link><div className="mt-6 h-48 animate-pulse rounded-3xl bg-gradient-to-br from-emerald-100 to-lime-50" /><p className="mt-5 text-slate-500">Loading merchant...</p></div></main>;
  if (error) return <main className="min-h-screen bg-[#f3f7f0] px-5 py-8"><div className="mx-auto max-w-6xl"><Link href="/" className="text-xs font-bold tracking-[0.16em] text-emerald-900">HOME</Link><p role="alert" className="mt-6 rounded-2xl border border-red-200 bg-white p-5 text-red-700">{error}</p></div></main>;
  if (!merchant) return <main className="min-h-screen bg-[#f3f7f0] px-5 py-8"><div className="mx-auto max-w-6xl"><Link href="/" className="text-xs font-bold tracking-[0.16em] text-emerald-900">HOME</Link><p className="mt-6 rounded-2xl border border-emerald-900/10 bg-white p-5 text-slate-600">Merchant not found.</p></div></main>;

  return (
    <main className="min-h-screen bg-[#f3f7f0] px-4 py-5 sm:px-6 sm:py-8">
     <div className="mx-auto max-w-6xl">
      <Link href="/" className="inline-flex rounded-full border border-emerald-200 bg-white px-4 py-2 text-xs font-bold tracking-[0.16em] text-emerald-900 transition hover:border-emerald-400 hover:bg-emerald-50">HOME</Link>
      <header className="relative isolate mt-6 flex flex-col items-center gap-6 overflow-hidden rounded-3xl border border-emerald-900/10 bg-gradient-to-br from-emerald-100 via-lime-50 to-white p-6 text-center shadow-sm sm:flex-row sm:text-left sm:p-8">
        <div className="pointer-events-none absolute -right-10 -top-20 z-0 h-64 w-64 rounded-full bg-lime-200/40 blur-3xl" />
        {merchant.profileImageUrl ? (
          <Image
            src={merchant.profileImageUrl}
            alt={merchant.shopName + ' orchard'}
            width={160}
            height={160}
            unoptimized
            className="relative z-10 h-32 w-32 shrink-0 rounded-2xl border border-white/80 object-cover shadow-md sm:h-40 sm:w-40"
          />
        ) : (
          <div className="relative z-10 flex h-32 w-32 shrink-0 items-center justify-center rounded-2xl border border-emerald-900/10 bg-gradient-to-br from-emerald-700 to-emerald-900 text-5xl font-bold text-lime-100 shadow-md sm:h-40 sm:w-40" aria-hidden="true">
            {merchant.shopName?.[0]?.toUpperCase() ?? 'M'}
          </div>
        )}
        <div className="relative z-10 min-w-0 text-emerald-950">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-800">AppleMandi merchant</p>
          <h1 className="mt-2 break-words text-3xl font-bold tracking-tight sm:text-4xl">{merchant.shopName}</h1>
          <p className="mt-2 text-sm text-emerald-950/70">{merchant.district}, {merchant.state}</p>
          <div className="flex justify-center sm:justify-start">
            <RatingStars rating={merchant.rating} totalReviews={merchant.totalReviews} />
          </div>
          {merchant.userId?.phone ? (
            <a href={`tel:${merchant.userId.phone}`} className="mt-5 inline-flex rounded-xl border border-emerald-800/20 bg-white/70 px-4 py-2.5 text-sm font-semibold text-emerald-900 transition hover:bg-white">
              Call merchant · {merchant.userId.phone}
            </a>
          ) : (
            <p className="mt-5 text-sm text-emerald-950/60">Phone contact is not available.</p>
          )}
        </div>
      </header>

      <section aria-labelledby="listings-heading" className="mt-8">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
          <div>
            {/* <p className="text-xs font-semibold uppercase tracking-widest text-emerald-700">Available produce</p> */}
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-700">Available produce</p>
            <h2 id="listings-heading" className="mt-1 text-2xl font-bold text-slate-900">Fresh from this shop</h2>
          </div>
          <span className="text-sm text-slate-500">{listings.length} {listings.length === 1 ? 'listing' : 'listings'}</span>
        </div>
        {listings.length === 0 ? (
          <div className="rounded-2xl border border-emerald-900/10 bg-white p-6 text-sm text-slate-600">This merchant has no active listings yet.</div>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2">
            {listings.map((listing) => (
              <li key={listing.id} className="flex h-full flex-col rounded-2xl border border-emerald-900/10 bg-gradient-to-b from-white to-emerald-50/70 p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-700/25 hover:shadow-md">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-lg font-semibold text-slate-900">{listing.variety}</h3>
                  <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">{listing.status}</span>
                </div>
                {(listing.market || listing.grade) && (
                  <p className="mt-2 text-sm text-slate-500">
                    {listing.market ? 'Mandi: ' + listing.market : ''}
                    {listing.market && listing.grade ? ' · ' : ''}
                    {listing.grade ? 'Grade: ' + listing.grade : ''}
                  </p>
                )}
                <div className="mt-4 flex flex-wrap items-end justify-between gap-3 border-t border-emerald-900/10 pt-4">
                  <p className="text-sm text-slate-600">{Number(listing.quantity).toLocaleString('en-IN')} {listing.unit} available</p>
                  <p className="text-lg font-bold text-emerald-800">₹{Number(listing.askingPricePerUnit).toLocaleString('en-IN')} <span className="text-xs font-medium text-slate-500">/ {listing.unit}</span></p>
                </div>
                {listing.status === 'ACTIVE' && Number(listing.quantity) > 0 && <Link href={`/checkout?listingId=${encodeURIComponent(listing.id)}`} className="mt-4 block w-full rounded-xl bg-emerald-800 px-4 py-3 text-center text-sm font-bold text-white transition hover:bg-emerald-900 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-emerald-200">Request to buy</Link>}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-label="Merchant reviews" className="mt-8 grid items-start gap-5 lg:grid-cols-2">
        <form onSubmit={handleReviewSubmit} className="rounded-2xl border border-emerald-900/10 bg-white p-5 shadow-sm sm:p-6">
          <p className="text-xs font-semibold uppercase tracking-widest text-emerald-700">Share feedback</p>
          <h2 className="mt-1 text-xl font-bold text-slate-900">Leave a review</h2>
          <p className="mt-1 text-sm text-slate-600">Rate your experience from 1 to 5 and leave a comment.</p>

          <label className="mt-5 block text-sm font-medium text-slate-700">
            Your name <span className="font-normal text-slate-500">(optional)</span>
            <input value={reviewerName} onChange={(event) => setReviewerName(event.target.value)} maxLength={100} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-100" placeholder="Marketplace visitor" />
          </label>
          <label className="mt-4 block text-sm font-medium text-slate-700">
            Rating
            <select required value={rating} onChange={(event) => setRating(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-100">
              <option value="5">5 out of 5 stars</option>
              <option value="4">4 out of 5 stars</option>
              <option value="3">3 out of 5 stars</option>
              <option value="2">2 out of 5 stars</option>
              <option value="1">1 out of 5 stars</option>
            </select>
          </label>
          <label className="mt-4 block text-sm font-medium text-slate-700">
            Comment
            <textarea required value={comment} onChange={(event) => setComment(event.target.value)} maxLength={1000} rows={4} className="mt-1 w-full resize-y rounded-lg border border-slate-300 px-3 py-2.5 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-100" placeholder="Share your experience with this merchant" />
          </label>
          <p className="mt-1 text-right text-xs text-slate-500">{comment.length}/1000</p>
          {reviewMessage && (
            <p role="status" className={'mt-3 rounded-lg p-3 text-sm ' + (reviewMessage.type === 'success' ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-800')}>
              {reviewMessage.text}
            </p>
          )}
          <button disabled={submittingReview} className="mt-4 w-full rounded-lg bg-emerald-700 px-5 py-3 font-semibold text-white transition hover:bg-emerald-800 disabled:cursor-wait disabled:opacity-60">
            {submittingReview ? 'Submitting…' : 'Submit review'}
          </button>
        </form>

        <div className="rounded-2xl border border-emerald-900/10 bg-gradient-to-b from-white to-emerald-50/60 p-5 shadow-sm sm:p-6">
          {/* <p className="text-xs font-semibold uppercase tracking-widest text-emerald-700">Community feedback</p> */}
          <h2 className="mt-1 text-xl font-bold text-slate-900">Customer reviews</h2>
          <p className="mt-1 text-sm text-slate-600">
            {merchant.totalReviews > 0
              ? 'Average rating: ' + Number(merchant.rating).toFixed(1) + ' out of 5 from ' + merchant.totalReviews + ' reviews.'
              : 'No reviews yet. Be the first to leave one.'}
          </p>
          {reviews.length > 0 && (
            <div className="mt-4 space-y-3">
              {reviews.map((review) => (
                <article key={review.id} className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-semibold text-slate-900">{review.reviewerName}</h3>
                    <span className="font-semibold text-amber-700">{review.rating} / 5 ★</span>
                  </div>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-600">{review.comment}</p>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
     </div>
    </main>
  );
}

