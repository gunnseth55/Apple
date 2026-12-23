'use client';
import Link from "next/link";

import { useState, useEffect } from 'react';

const VARIETIES = [
  { id: 'Royal Delicious', name: 'Royal Delicious', badge: 'High Demand' },
  { id: 'Golden Delicious', name: 'Golden Delicious', badge: 'Standard' },
  { id: 'Red Delicious', name: 'Red Delicious', badge: 'Classic' },
  { id: 'Kinnaur Red', name: 'Kinnaur Red', badge: 'Premium' },
  { id: 'Gala', name: 'Gala', badge: 'Early Season' },
  { id: 'Granny Smith', name:'Granny Smith', badge:'Premium'},
  { id: 'Red Love', name:'Red Love', badge:'Classic'},
];

export default function NewListingPage() {
  const [merchants, setMerchants] = useState([]);
  const [selectedMerchant, setSelectedMerchant] = useState(null);
  const [merchantLoading, setMerchantLoading] = useState(true);
  const [merchantError, setMerchantError] = useState('');
  const [needsSetup, setNeedsSetup] = useState(false);
  const [selectedVariety, setSelectedVariety] = useState(VARIETIES[0]);
  const [seriesOptions, setSeriesOptions] = useState([]);
  const [selectedSeriesKey, setSelectedSeriesKey] = useState('');
  const [seriesMode, setSeriesMode] = useState('supported');
  const [manualMarket, setManualMarket] = useState('');
  const [manualGrade, setManualGrade] = useState('');
  const [loadingSeries, setLoadingSeries] = useState(false);
  const [seriesError, setSeriesError] = useState('');
  const [pricePrediction, setPricePrediction] = useState(null);
  const [predicting, setPredicting] = useState(false);
  const [predictionError, setPredictionError] = useState('');
  const [quantity, setQuantity] = useState('');
  const [price, setPrice] = useState('');
  const [unit, setUnit] = useState('kg');
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState(null);

  useEffect(() => {
    async function loadMerchantAccount() {
      try {
        const res = await fetch('/api/merchant/account', { cache: 'no-store' });
        const json = await res.json();
        if (!res.ok) {
          const error = new Error(json.error || 'Sign in to your merchant account before adding a listing.');
          error.status = res.status;
          throw error;
        }
        setMerchants([json.data]);
        setSelectedMerchant(json.data);
      } catch (err) {
        setMerchantError(err.message || 'Could not load your merchant account.');
        setNeedsSetup(err.status === 404);
      } finally {
        setMerchantLoading(false);
      }
    }

    loadMerchantAccount();
  }, []);

  useEffect(() => {
    if (!selectedMerchant) return;

    let active = true;
    async function loadSeriesOptions() {
      setLoadingSeries(true);
      setSeriesOptions([]);
      setSelectedSeriesKey('');
      setManualMarket('');
      setManualGrade('');
      setPricePrediction(null);
      setSeriesError('');
      setPredictionError('');
      try {
        const query = new URLSearchParams({
          district: selectedMerchant.district,
          variety: selectedVariety.id,
        });
        const res = await fetch(`/api/pricing/options?${query}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || data.detail || 'Could not load market series.');
        if (!active) return;
        const options = data.series || [];
        setSeriesOptions(options);
        if (options.length) {
          // Options are ordered by report count, so show the best-covered
          // available series immediately while still letting the merchant choose.
          setSelectedSeriesKey(`${options[0].market}::${options[0].grade}`);
          setSeriesMode('supported');
        } else {
          setSeriesMode('manual');
        }
      } catch (err) {
        if (active) setSeriesError(err.message);
      } finally {
        if (active) setLoadingSeries(false);
      }
    }

    loadSeriesOptions();
    return () => { active = false; };
  }, [selectedVariety, selectedMerchant]);

  const selectedSeries = seriesOptions.find(
    (series) => `${series.market}::${series.grade}` === selectedSeriesKey
  );
  const listingMarket = seriesMode === 'supported'
    ? selectedSeries?.market || ''
    : seriesMode === 'manual' ? manualMarket.trim() : '';
  const listingGrade = seriesMode === 'supported'
    ? selectedSeries?.grade || ''
    : seriesMode === 'manual' ? manualGrade.trim() : '';
  const hasSelectedPredictionSeries = Boolean(selectedMerchant && selectedSeries && seriesMode === 'supported');
  const visiblePrediction = hasSelectedPredictionSeries ? pricePrediction : null;
  const visiblePredicting = hasSelectedPredictionSeries && predicting;

  useEffect(() => {
    if (!selectedMerchant || !selectedSeries || seriesMode !== 'supported') return;

    let active = true;
    async function getPrediction() {
      setPredicting(true);
      setPricePrediction(null);
      setPredictionError('');
      try {
        const query = new URLSearchParams({
          district: selectedMerchant.district,
          variety: selectedVariety.id,
          market: selectedSeries.market,
          grade: selectedSeries.grade,
        });
        const res = await fetch(`/api/pricing/predict?${query}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.detail || data.error || 'CatBoost prediction failed.');
        if (active) setPricePrediction(data);
      } catch (err) {
        if (active) setPredictionError(err.message);
      } finally {
        if (active) setPredicting(false);
      }
    }

    getPrediction();
    return () => { active = false; };
  }, [selectedSeriesKey, selectedSeries, seriesOptions, selectedMerchant, selectedVariety, seriesMode]);

  const numPrice = Number(price);
  const kilogramsPerUnit = { kg: 1, quintal: 100, crate: 20, Carton: 20 }[unit] || 1;
  const pricePerKg = numPrice / kilogramsPerUnit;
  const minLimit = visiblePrediction?.prediction?.suggestedMinPrice;
  const maxLimit = visiblePrediction?.prediction?.suggestedMaxPrice;
  const recentReportGap = visiblePrediction?.features?.daysSincePreviousReport;
  const predictionIsStale = recentReportGap > 90;
  const isAnomalyLow = visiblePrediction && !predictionIsStale && price && pricePerKg < minLimit * 0.6;
  const isAnomalyHigh = visiblePrediction && !predictionIsStale && price && pricePerKg > maxLimit * 1.4;
  const isAnomaly = isAnomalyLow || isAnomalyHigh;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedMerchant) return;

    setSubmitting(true);
    setStatus(null);

    try {
      const res = await fetch('/api/listings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cropType: 'Apple',
          variety: selectedVariety.id,
          market: listingMarket,
          grade: listingGrade,
          quantity: Number(quantity),
          unit,
          askingPricePerUnit: numPrice,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Failed to submit listing');
      }

      setStatus({
        type: 'success',
        text: data.modelDetails?.guidanceUnavailable
          ? 'Listing published without model price guidance. You can still set your own asking price.'
          : data.modelDetails?.isAnomaly
          ? 'Listing published, but flagged as a price anomaly.'
          : data.modelDetails?.priceGuidanceStale
            ? 'Listing published. Historical price guidance was too old to flag the asking price.'
          : 'Listing published successfully!',
      });

      setQuantity('');
      setPrice('');
    } catch (err) {
      setStatus({ type: 'error', text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#f3f7f0] px-4 py-5 text-stone-900 sm:px-6 sm:py-8">
      <div className="mx-auto max-w-6xl">
        <Link href="/" className="inline-flex rounded-full border border-emerald-200 bg-white px-4 py-2 text-xs font-bold tracking-[0.16em] text-emerald-900 transition hover:border-emerald-400 hover:bg-emerald-50">HOME</Link>
        <header className="relative isolate mb-6 mt-6 flex flex-col gap-4 overflow-hidden rounded-3xl border border-emerald-900/10 bg-gradient-to-br from-emerald-100 via-lime-50 to-white px-6 py-8 shadow-sm sm:flex-row sm:items-end sm:justify-between sm:px-10 sm:py-10">
          <div className="pointer-events-none absolute -right-10 -top-20 z-0 h-64 w-64 rounded-full bg-lime-200/40 blur-3xl" />
          <div className="relative z-10">
            <Link href="/merchant/workers"><p className="mb-3 inline-flex rounded-full border border-emerald-800/10 bg-white/70 px-3 py-1 text-xs font-bold uppercase tracking-widest text-emerald-800 transition hover:bg-white">
             Worker management
            </p></Link>
            <h1 className="text-3xl font-bold tracking-tight text-emerald-950 sm:text-4xl">
              New apple listing
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-emerald-950/70">
              Bring your harvest to market. Add your stock, choose a variety,
              and set your asking price.
            </p>
          </div>

          <span className="relative z-10 self-start rounded-full border border-emerald-900/10 bg-white/75 px-4 py-2 text-xs font-semibold text-emerald-900 shadow-sm sm:self-auto">
            Merchant workspace
          </span>
        </header>

        {status && (
          <div
            role="status"
            className={`mb-6 rounded-2xl border px-5 py-4 text-sm ${
              status.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-red-200 bg-red-50 text-red-800'
            }`}
          >
            {status.text}
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="grid items-start gap-6 lg:grid-cols-3"
        >
          <div className="space-y-6 lg:col-span-2">
            <section
              aria-labelledby="stock-heading"
              className="rounded-3xl border border-emerald-900/10 bg-gradient-to-b from-white to-emerald-50/40 p-5 shadow-sm sm:p-8"
            >
              <div className="mb-7 flex items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-sm font-bold text-emerald-700">
                  01
                </span>
                <div>
                  <h2 id="stock-heading" className="text-lg font-semibold">
                    Your shop &amp; harvest
                  </h2>
                  <p className="mt-1 text-sm text-stone-500">
                    Choose where you sell and what you grow.
                  </p>
                </div>
              </div>

              <label
                htmlFor="merchant"
                className="mb-2 block text-sm font-semibold"
              >
                Signed-in merchant / yard
              </label>
              <select
                id="merchant"
                value={selectedMerchant?.id || ''}
                onChange={(e) => {
                  const merchant = merchants.find(
                    (item) => item.id === e.target.value
                  );
                  setSelectedMerchant(merchant);
                }}
                className="w-full rounded-xl border border-stone-300 bg-white px-4 py-3 text-sm transition focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-100"
              >
                {!merchants.length && (
                  <option value="">No merchant shops available</option>
                )}
                {merchants.map((merchant) => (
                  <option key={merchant.id} value={merchant.id}>
                    {merchant.shopName} — {merchant.district}, {merchant.state}
                  </option>
                ))}
              </select>
              {!selectedMerchant && !merchantLoading && (
                <p className="mt-2 text-sm text-red-700">
                  {merchantError || 'Sign in to your merchant account to add a listing.'}{' '}
                  <Link className="font-semibold underline" href={needsSetup ? '/onboarding' : '/merchant/account'}>{needsSetup ? 'Restore shop profile' : 'Sign in'}</Link>
                </p>
              )}

              <fieldset className="mt-7">
                <legend className="mb-3 text-sm font-semibold">
                  Apple variety
                </legend>
                <p className="-mt-1 mb-3 text-xs text-stone-500">
                  Each submission is for one variety. To list another variety, publish this one and create a separate listing.
                </p>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {VARIETIES.map((variety) => {
                    const isSelected = selectedVariety.id === variety.id;

                    return (
                      <button
                        type="button"
                        key={variety.id}
                        aria-pressed={isSelected}
                        onClick={() => setSelectedVariety(variety)}
                        className={`relative cursor-pointer rounded-2xl border p-4 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 ${
                          isSelected
                            ? 'border-emerald-600 bg-emerald-50 ring-1 ring-emerald-600'
                            : 'border-stone-200 bg-white hover:border-emerald-300 hover:bg-stone-50'
                        }`}
                      >
                        <div className="mb-4 flex items-center justify-between">
                          <span
                            aria-hidden="true"
                            className={`h-3 w-3 rounded-full ${
                              isSelected
                                ? 'bg-emerald-600'
                                : 'bg-stone-200'
                            }`}
                          />
                          <span
                            aria-hidden="true"
                            className={`flex h-5 w-5 items-center justify-center rounded-full border text-xs ${
                              isSelected
                                ? 'border-emerald-600 bg-emerald-600 text-white'
                                : 'border-stone-300 text-transparent'
                            }`}
                          >
                            ✓
                          </span>
                        </div>

                        <div className="text-sm font-semibold">
                          {variety.name}
                        </div>
                        <div
                          className={`mt-1 text-xs ${
                            isSelected
                              ? 'text-emerald-700'
                              : 'text-stone-500'
                          }`}
                        >
                          {variety.badge}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              <div className="mt-6">
                <label htmlFor="market-series" className="mb-2 block text-sm font-semibold">
                  Mandi and grade
                </label>
                <div className="mb-3 flex flex-wrap gap-2" role="group" aria-label="Mandi and grade options">
                  <button type="button" disabled={loadingSeries || seriesOptions.length === 0} onClick={() => setSeriesMode('supported')} aria-pressed={seriesMode === 'supported'} className={`rounded-lg border px-3 py-2 text-xs font-semibold ${seriesMode === 'supported' ? 'border-emerald-700 bg-emerald-50 text-emerald-800' : 'border-stone-300 text-stone-600'} disabled:cursor-not-allowed disabled:opacity-50`}>Suggested</button>
                  <button type="button" onClick={() => setSeriesMode('manual')} aria-pressed={seriesMode === 'manual'} className={`rounded-lg border px-3 py-2 text-xs font-semibold ${seriesMode === 'manual' ? 'border-emerald-700 bg-emerald-50 text-emerald-800' : 'border-stone-300 text-stone-600'}`}>Enter my own</button>
                  <button type="button" onClick={() => setSeriesMode('none')} aria-pressed={seriesMode === 'none'} className={`rounded-lg border px-3 py-2 text-xs font-semibold ${seriesMode === 'none' ? 'border-emerald-700 bg-emerald-50 text-emerald-800' : 'border-stone-300 text-stone-600'}`}>Publish without them</button>
                </div>
                {seriesMode === 'supported' && <select
                  id="market-series"
                  value={selectedSeriesKey}
                  disabled={loadingSeries || seriesOptions.length === 0}
                  onChange={(event) => setSelectedSeriesKey(event.target.value)}
                  className="w-full rounded-xl border border-stone-300 bg-white px-4 py-3 text-sm transition focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-100 disabled:bg-stone-100"
                >
                  <option value="">
                    {loadingSeries ? 'Loading supported mandi and grades...' : 'Choose a mandi and grade'}
                  </option>
                  {seriesOptions.map((series) => (
                    <option
                      key={`${series.market}::${series.grade}`}
                      value={`${series.market}::${series.grade}`}
                    >
                      {series.market} · {series.grade}
                    </option>
                  ))}
                </select>}
                {seriesMode === 'manual' && (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="text-sm font-medium">Mandi / market (optional)
                      <input value={manualMarket} onChange={(event) => setManualMarket(event.target.value)} maxLength={100} placeholder="Enter a mandi or market" className="mt-2 w-full rounded-xl border border-stone-300 bg-white px-4 py-3 text-sm" />
                    </label>
                    <label className="text-sm font-medium">Grade (optional)
                      <input value={manualGrade} onChange={(event) => setManualGrade(event.target.value)} maxLength={100} placeholder="Enter a grade" className="mt-2 w-full rounded-xl border border-stone-300 bg-white px-4 py-3 text-sm" />
                    </label>
                    <p className="text-xs leading-5 text-stone-500 sm:col-span-2">If this market and grade are not in the pricing model, your listing can still be published without model guidance.</p>
                  </div>
                )}
                {seriesMode === 'none' && <p className="rounded-xl bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-800">The listing will be published without a mandi, grade, or model price guidance.</p>}
                {seriesError ? (
                  <p className="mt-2 text-xs leading-5 text-red-700">{seriesError}</p>
                ) : seriesMode !== 'supported' ? null : !loadingSeries && seriesOptions.length === 0 ? (
                  <p className="mt-2 text-xs leading-5 text-stone-500">
                    No supported historical series has enough reports for this district and variety.
                  </p>
                ) : selectedSeries ? (
                  <p className="mt-2 text-xs leading-5 text-stone-500">
                    {selectedSeries.reportCount} historical reports in this series. Confirm this is your mandi and grade.
                  </p>
                ) : null}
              </div>
            </section>

            <section
              aria-labelledby="price-heading"
              className="rounded-3xl border border-emerald-900/10 bg-gradient-to-b from-white to-lime-50/40 p-5 shadow-sm sm:p-8"
            >
              <div className="mb-7 flex items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-sm font-bold text-emerald-700">
                  02
                </span>
                <div>
                  <h2 id="price-heading" className="text-lg font-semibold">
                    Quantity &amp; pricing
                  </h2>
                  <p className="mt-1 text-sm text-stone-500">
                    Let buyers know what is available.
                  </p>
                </div>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="quantity"
                    className="mb-2 block text-sm font-semibold"
                  >
                    Available quantity{' '}
                    <span className="text-emerald-700">*</span>
                  </label>
                  <input
                    id="quantity"
                    type="number"
                    required
                    min="1"
                    placeholder="e.g. 1500"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    className="w-full rounded-xl border border-stone-300 bg-white px-4 py-3 text-sm transition placeholder:text-stone-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-100"
                  />
                </div>

                <div>
                  <label
                    htmlFor="unit"
                    className="mb-2 block text-sm font-semibold"
                  >
                    Unit
                  </label>
                  <select
                    id="unit"
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    className="w-full rounded-xl border border-stone-300 bg-white px-4 py-3 text-sm transition focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-100"
                  >
                    <option value="kg">Kilogram (kg)</option>
                    <option value="quintal">Quintal (100 kg)</option>
                    <option value="crate">Crate (20–25 kg)</option>
                    <option value="Carton">Carton (20 kg) </option>
                  </select>
                </div>
              </div>

              <div className="mt-6">
                <label
                  htmlFor="asking-price"
                  className="mb-2 block text-sm font-semibold"
                >
                  Asking price per {unit}{' '}
                  <span className="text-emerald-700">*</span>
                </label>

                <div className="relative">
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-stone-500"
                  >
                    ₹
                  </span>
                  <input
                    id="asking-price"
                    type="number"
                    required
                    step="0.5"
                    placeholder="Enter your price"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    aria-invalid={Boolean(isAnomaly)}
                    aria-describedby={
                      isAnomaly ? 'price-warning' : 'price-help'
                    }
                    className={`w-full rounded-xl border bg-white py-3 pl-10 pr-4 text-sm transition placeholder:text-stone-400 focus:outline-none focus:ring-2 ${
                      isAnomaly
                        ? 'border-red-400 focus:border-red-500 focus:ring-red-100'
                        : 'border-stone-300 focus:border-emerald-600 focus:ring-emerald-100'
                    }`}
                  />
                </div>

                {isAnomaly ? (
                  <p
                    id="price-warning"
                    className="mt-3 rounded-xl bg-red-50 px-4 py-3 text-sm leading-6 text-red-700"
                  >
                    This price is outside the usual range. Your listing may
                    be flagged for review.
                  </p>
                ) : predictionIsStale ? (
                  <p id="price-help" className="mt-3 rounded-xl bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-800">
                    This CatBoost estimate uses a report from {visiblePrediction.features.lastReportDate} ({recentReportGap} days ago). It is historical guidance and will not be used to flag this asking price.
                  </p>
                ) : seriesMode !== 'supported' || !selectedSeries ? (
                  <p
                    id="price-help"
                    className="mt-2 text-xs leading-5 text-stone-500"
                  >
                    Set your asking price manually. Without a supported mandi and grade, no model range check will be applied.
                  </p>
                ) : (
                  <p
                    id="price-help"
                    className="mt-2 text-xs leading-5 text-stone-500"
                  >
                    Use the market guidance as a reference when setting your
                    price.
                  </p>
                )}
              </div>
              <section
                aria-labelledby="guidance-heading"
                className="mt-6 overflow-hidden rounded-3xl border border-emerald-900 bg-emerald-950 text-white shadow-sm"
              >
                <div className="border-b border-emerald-800 p-6">
                  <p className="text-xs font-semibold uppercase tracking-widest text-emerald-300">
                    Market guidance
                  </p>
                  <h2
                    id="guidance-heading"
                    className="mt-3 text-xl font-semibold"
                  >
                    A starting point for your price.
                  </h2>
                  <p className="mt-2 text-sm text-emerald-200">
                    {selectedVariety.name} ·{' '}
                    {selectedMerchant?.district || 'Select a merchant'}
                    {listingMarket ? ` · ${listingMarket}` : ''}{listingGrade ? ` · ${listingGrade}` : ''}
                  </p>
                </div>

                <div
                  className="p-6"
                  aria-live="polite"
                  aria-busy={visiblePredicting}
                >
                  {visiblePredicting ? (
                    <p className="py-4 text-sm text-emerald-200">
                      Finding your suggested price range...
                    </p>
                  ) : visiblePrediction ? (
                    <>
                      <p className="text-xs text-emerald-200">
                        CatBoost model range per kg
                      </p>
                      <p className="mt-2 text-3xl font-semibold tracking-tight">
                        ₹{visiblePrediction.prediction.suggestedMinPrice}–₹
                        {visiblePrediction.prediction.suggestedMaxPrice}
                      </p>

                      <div className="mt-5 flex items-center justify-between gap-3 rounded-xl bg-emerald-900 px-4 py-3 text-sm">
                        <span className="text-emerald-200">
                          Expected median
                        </span>
                        <span className="font-semibold">
                          ₹{visiblePrediction.prediction.expectedMedianPrice}/kg
                        </span>
                      </div>

                      <p className="mt-4 text-xs leading-5 text-emerald-200">
                        The model uses the last reported price (₹{visiblePrediction.features.previousPrice}/kg),
                        the median of the previous seven reports (₹{visiblePrediction.features.medianPrevious7}/kg),
                        and a {visiblePrediction.features.daysSincePreviousReport}-day report gap.
                        Latest series report: {visiblePrediction.features.lastReportDate}.
                        Training data through: {visiblePrediction.trainingDataThrough}.
                      </p>
                      {predictionIsStale && (
                        <p className="mt-3 rounded-xl bg-amber-900 px-4 py-3 text-xs leading-5 text-amber-100">
                          Historical estimate: this mandi series has not reported in {recentReportGap} days. Treat the range as outdated guidance, not a current mandi quote.
                        </p>
                      )}
                    </>
                  ) : predictionError ? (
                    <p className="py-4 text-sm leading-6 text-amber-100">
                      Actual CatBoost prediction unavailable: {predictionError}
                    </p>
                  ) : seriesError ? (
                    <p className="py-4 text-sm leading-6 text-amber-100">
                      Could not load mandi and grade options: {seriesError}
                    </p>
                  ) : !selectedMerchant ? (
                    <p className="py-4 text-sm leading-6 text-emerald-200">
                      Select a merchant to choose its district’s supported market series.
                    </p>
                  ) : seriesMode === 'none' ? (
                    <p className="py-4 text-sm leading-6 text-emerald-200">Your asking price will be published without model guidance.</p>
                  ) : seriesMode === 'manual' ? (
                    <p className="py-4 text-sm leading-6 text-emerald-200">Your listing can use the mandi and grade you enter. Price guidance may not be available for custom values.</p>
                  ) : seriesOptions.length === 0 && !loadingSeries ? (
                    <p className="py-4 text-sm leading-6 text-emerald-200">
                      No supported market and grade history is available for this district and variety.
                    </p>
                  ) : (
                    <p className="py-4 text-sm leading-6 text-emerald-200">
                      Select a mandi and grade to get a CatBoost prediction from its historical reports.
                    </p>
                  )}
                </div>
              </section>
            </section>
          </div>

          <aside className="space-y-5 lg:sticky lg:top-6">

            <section
              aria-labelledby="summary-heading"
              className="rounded-3xl border border-emerald-900/10 bg-gradient-to-b from-white to-emerald-50/70 p-6 shadow-sm"
            >
              <h2 id="summary-heading" className="text-base font-semibold">
                Your listing at a glance
              </h2>

              <dl className="mt-5 space-y-4 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-stone-500">Variety</dt>
                  <dd className="text-right font-medium">
                    {selectedVariety.name}
                  </dd>
                </div>

                <div className="flex justify-between gap-4">
                  <dt className="text-stone-500">Quantity</dt>
                  <dd className="font-medium">
                    {quantity ? `${quantity} ${unit}` : 'Not set'}
                  </dd>
                </div>

                <div className="flex justify-between gap-4 border-t border-stone-100 pt-4">
                  <dt className="text-stone-500">Asking price</dt>
                  <dd className="font-semibold text-emerald-700">
                    {price ? `₹${price}/${unit}` : 'Not set'}
                  </dd>
                </div>
              </dl>

              <button
                type="submit"
                disabled={submitting || !selectedMerchant || merchantLoading}
                className="mt-6 flex w-full cursor-pointer items-center justify-center gap-3 rounded-xl bg-emerald-700 px-5 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-stone-300 disabled:shadow-none"
              >
                {submitting ? 'Publishing...' : 'Publish listing'}
                <span aria-hidden="true">→</span>
              </button>

              <p className="mt-3 text-center text-xs leading-5 text-stone-500">
                {!selectedMerchant
                  ? 'Sign in to your merchant account to publish a listing.'
                  : 'This listing will be added to your signed-in merchant account.'}
              </p>
            </section>
          </aside>
        </form>
      </div>
    </main>
  );
}
