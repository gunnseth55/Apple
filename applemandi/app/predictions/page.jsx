'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';

function VarietyPriceChart({ predictions }) {
  const varieties = Object.values(
    predictions.reduce((groups, row) => {
      const name = row.variety || 'Other';
      const current = groups[name] ?? { name, min: 0, median: 0, max: 0, count: 0 };
      current.min += Number(row.prediction.suggestedMinPrice) || 0;
      current.median += Number(row.prediction.expectedMedianPrice) || 0;
      current.max += Number(row.prediction.suggestedMaxPrice) || 0;
      current.count += 1;
      groups[name] = current;
      return groups;
    }, {}),
  )
    .map((item) => ({
      ...item,
      min: item.min / item.count,
      median: item.median / item.count,
      max: item.max / item.count,
    }))
    .sort((a, b) => b.median - a.median);

  const maxPrice = Math.max(...varieties.map((item) => item.max), 1);
  const chartWidth = 720;
  const labelWidth = 120;
  const plotWidth = chartWidth - labelWidth - 20;
  const rowHeight = 58;
  const chartHeight = Math.max(varieties.length * rowHeight + 34, 110);
  const ticks = 4;
  const x = (price) => labelWidth + (price / maxPrice) * plotWidth;

  return (
    <section className="mt-7 rounded-3xl border border-emerald-900/10 bg-gradient-to-br from-white via-white to-emerald-50 p-5 text-emerald-950 shadow-sm sm:p-7" aria-labelledby="variety-chart-title">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="variety-chart-title" className="text-xl font-semibold">Price comparison by variety</h2>
          <p className="mt-1 text-sm text-emerald-950/65">Average predicted price range across the listed markets, in ₹/kg.</p>
        </div>
        <div className="flex gap-4 text-xs text-emerald-950/70" aria-label="Chart legend">
          <span className="flex items-center gap-2"><i className="h-2 w-4 rounded bg-lime-400" />Predicted range</span>
          <span className="flex items-center gap-2"><i className="h-3 w-3 rounded-full bg-emerald-800 ring-2 ring-emerald-100" />Expected</span>
        </div>
      </div>
      <div className="mt-5 overflow-x-auto">
        <svg className="min-w-[560px]" viewBox={`0 0 ${chartWidth} ${chartHeight}`} role="img" aria-label={`Average predicted prices by variety: ${varieties.map((item) => `${item.name}, ₹${Math.round(item.min)} to ₹${Math.round(item.max)} per kg, expected ₹${Math.round(item.median)}`).join('; ')}`}>
          {Array.from({ length: ticks + 1 }, (_, index) => {
            const price = (maxPrice * index) / ticks;
            const px = x(price);
            return (
              <g key={index}>
                <line x1={px} y1="16" x2={px} y2={chartHeight - 24} stroke="#065f46" strokeOpacity="0.12" />
                <text x={px} y={chartHeight - 5} textAnchor="middle" fill="#64748b" fontSize="11">₹{Math.round(price)}</text>
              </g>
            );
          })}
          {varieties.map((item, index) => {
            const cy = 28 + index * rowHeight;
            return (
              <g key={item.name}>
                <text x="0" y={cy + 4} fill="#123b2d" fontSize="13" fontWeight="600">{item.name.length > 17 ? `${item.name.slice(0, 16)}…` : item.name}</text>
                <line x1={x(item.min)} y1={cy} x2={x(item.max)} y2={cy} stroke="#a3c986" strokeWidth="10" strokeLinecap="round" />
                <circle cx={x(item.median)} cy={cy} r="7" fill="#047857" stroke="white" strokeWidth="3" />
                <text x={Math.min(x(item.max) + 10, chartWidth - 6)} y={cy + 4} fill="#166534" fontSize="11">₹{Math.round(item.median)}</text>
              </g>
            );
          })}
        </svg>
      </div>
    </section>
  );
}

export default function PredictionsPage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch('/api/pricing/predictions', { cache: 'no-store' })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.detail || result.error || 'Could not load predictions.');
        setData(result);
      })
      .catch((reason) => setError(reason.message));
  }, []);

  return (
    <div className="min-h-screen bg-[#f3f7f0]">
      
    <main className="mx-auto w-full max-w-6xl px-5 py-6 sm:py-8">
      <Link href="/" className="inline-flex rounded-full border border-emerald-200 bg-white px-4 py-2 text-xs font-bold tracking-[0.16em] text-emerald-900 transition hover:border-emerald-400 hover:bg-emerald-50">HOME</Link>
      <header className="relative isolate mt-6 overflow-hidden rounded-3xl border border-emerald-900/10 bg-gradient-to-br from-emerald-100 via-lime-50 to-white px-6 py-8 shadow-sm sm:px-10 sm:py-10">
      <div className="pointer-events-none absolute -right-10 -top-20 z-0 h-64 w-64 rounded-full bg-lime-200/40 blur-3xl" />
      <div className="relative z-10">
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-800">Market insights</p>
      <h1 className="mt-3 text-3xl font-bold tracking-tight text-emerald-950 sm:text-4xl">Apple price predictions</h1>
      <p className="mt-2 text-sm text-emerald-950/70">
        {data ? `Predictions for ${data.count} supported market series · ${data.targetDate} · ₹ per kg. Source reports run through 2025-12-31; last report dates are shown below.` : 'Current model predictions by district and variety.'}
      </p>

      </div>
      </header>

      {error ? (
        <p className="mt-6 rounded-lg bg-red-50 p-4 text-red-800">{error}</p>
      ) : !data ? (
        <p className="mt-6 rounded-2xl border border-emerald-900/10 bg-white p-5 text-emerald-900/70">Loading predictions…</p>
      ) : data.predictions.length === 0 ? (
        <p className="mt-6 rounded-2xl border border-emerald-900/10 bg-white p-5 text-emerald-900/70">No market series have enough recent history for a prediction.</p>
      ) : (
        <>
        <VarietyPriceChart predictions={data.predictions} />
        <div className="mt-6 overflow-x-auto rounded-2xl border border-emerald-900/10 bg-white shadow-sm">
          <table className="w-full text-left text-sm text-slate-700">
            <thead className="bg-emerald-50 text-emerald-950">
              <tr>
                <th className="px-4 py-3 font-medium">District</th>
                <th className="px-4 py-3 font-medium">Variety</th>
                <th className="px-4 py-3 font-medium">Market</th>
                <th className="px-4 py-3 font-medium">Grade</th>
                <th className="px-4 py-3 font-medium">Predicted range</th>
                <th className="px-4 py-3 font-medium">Expected price</th>
                <th className="px-4 py-3 font-medium">Last report</th>
              </tr>
            </thead>
            <tbody>
              {data.predictions.map((row) => (
                <tr key={`${row.district}-${row.market}-${row.variety}-${row.grade}`} className="border-t border-emerald-900/10 transition hover:bg-emerald-50/50">
                  <td className="px-4 py-3">{row.district}</td>
                  <td className="px-4 py-3">{row.variety}</td>
                  <td className="px-4 py-3">{row.market}</td>
                  <td className="px-4 py-3">{row.grade}</td>
                  <td className="px-4 py-3">₹{row.prediction.suggestedMinPrice}–₹{row.prediction.suggestedMaxPrice}/kg</td>
                  <td className="px-4 py-3 font-semibold text-emerald-800">₹{row.prediction.expectedMedianPrice}/kg</td>
                  <td className="px-4 py-3">{row.lastReportDate}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        </>
      )}
    </main>
    
    </div>
  );
}
