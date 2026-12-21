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

  if (loading) return <main className="mx-auto max-w-6xl px-4 py-10 text-slate-500">Loading merchant…</main>;
  if (error) return <main className="mx-auto max-w-6xl px-4 py-10 text-red-700">{error}</main>;
  if (!merchant) return <main className="mx-auto max-w-6xl px-4 py-10 text-slate-600">Merchant not found.</main>;

  return (
    <main className="mx-auto w-full max-w-6xl space-y-8 px-4 py-8 sm:px-6 sm:py-10">
      <header className="flex flex-col items-center gap-6 rounded-3xl bg-emerald-950 p-6 text-center text-white shadow-sm sm:flex-row sm:text-left sm:p-8">
        {merchant.profileImageUrl ? (
          <Image
            src={merchant.profileImageUrl}
            alt={merchant.shopName + ' orchard'}
            width={160}
            height={160}
            unoptimized
            className="h-32 w-32 shrink-0 rounded-2xl border border-white/20 object-cover sm:h-40 sm:w-40"
          />
        ) : (
          <div className="flex h-32 w-32 shrink-0 items-center justify-center rounded-2xl border border-white/20 bg-emerald-800 text-5xl font-bold text-emerald-100 sm:h-40 sm:w-40" aria-hidden="true">
            {merchant.shopName?.[0]?.toUpperCase() ?? 'M'}
          </div>
        )}
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-widest text-emerald-300">AppleMandi merchant</p>
          <h1 className="mt-2 break-words text-3xl font-bold sm:text-4xl">{merchant.shopName}</h1>
          <p className="mt-2 text-sm text-emerald-100">{merchant.district}, {merchant.state}</p>
          <div className="flex justify-center sm:justify-start">
            <RatingStars rating={merchant.rating} totalReviews={merchant.totalReviews} />
          </div>
          <button type="button" className="mt-5 rounded-lg border border-white/40 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10">
            Contact Now
          </button>
        </div>
      </header>

      <section aria-labelledby="listings-heading">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
          <div>
            {/* <p className="text-xs font-semibold uppercase tracking-widest text-emerald-700">Available produce</p> */}
            <h2 id="listings-heading" className="mt-1 text-2xl font-bold text-slate-900">Listings</h2>
          </div>
          <span className="text-sm text-slate-500">{listings.length} {listings.length === 1 ? 'listing' : 'listings'}</span>
        </div>
        {listings.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500">This merchant has no active listings yet.</div>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2">
            {listings.map((listing) => (
              <li key={listing.id} className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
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
                <div className="mt-4 flex flex-wrap items-end justify-between gap-3 border-t border-slate-100 pt-4">
                  <p className="text-sm text-slate-600">{Number(listing.quantity).toLocaleString('en-IN')} {listing.unit} available</p>
                  <p className="text-lg font-bold text-emerald-800">₹{Number(listing.askingPricePerUnit).toLocaleString('en-IN')} <span className="text-xs font-medium text-slate-500">/ {listing.unit}</span></p>
                </div>
                {listing.status === 'ACTIVE' && Number(listing.quantity) > 0 && <Link href={`/checkout?listingId=${encodeURIComponent(listing.id)}`} className="mt-4 block w-full rounded-lg border border-emerald-700 px-4 py-2.5 text-center text-sm font-semibold text-emerald-800 transition hover:bg-emerald-50">Request to buy</Link>}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-label="Merchant reviews" className="grid items-start gap-6 lg:grid-cols-2">
        <form onSubmit={handleReviewSubmit} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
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

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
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
    </main>
  );
}

