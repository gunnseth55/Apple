'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';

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
    <div className='bg-fixed bg-gradient-to-br from-emerald-950 via-teal-800 to-lime-200'>
      
    <main className="mx-auto w-full max-w-6xl px-5 py-10 ">
      <div className="sticky top-0 z-20 -mx-5 px-5 bg-fixed bg-gradient-to-br from-emerald-950 via-teal-800 to-lime-200">
      <Link href="/" className="text-sm text-gray-300 hover:underline">← Home</Link>
      <h1 className="mt-4 text-3xl font-semibold text-white">Apple price predictions</h1>
      <p className="mt-2 text-sm text-gray-300">
        {data ? `Predictions for ${data.count} supported market series · ${data.targetDate} · ₹ per kg. Source reports run through 2025-12-31; last report dates are shown below.` : 'Current model predictions by district and variety.'}
      </p>

      </div>

      {error ? (
        <p className="mt-6 rounded-lg bg-red-50 p-4 text-red-800">{error}</p>
      ) : !data ? (
        <p className="mt-6 text-white">Loading predictions…</p>
      ) : data.predictions.length === 0 ? (
        <p className="mt-6 text-white">No market series have enough recent history for a prediction.</p>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-lg border border-gray-200">
          <table className="w-full bg-gray-900/40 backdrop-blur-md border border-white/20 text-white text-left text-sm">
            <thead className=" text-gray-300">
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
                <tr key={`${row.district}-${row.market}-${row.variety}-${row.grade}`} className="border-t border-gray-200">
                  <td className="px-4 py-3">{row.district}</td>
                  <td className="px-4 py-3">{row.variety}</td>
                  <td className="px-4 py-3">{row.market}</td>
                  <td className="px-4 py-3">{row.grade}</td>
                  <td className="px-4 py-3">₹{row.prediction.suggestedMinPrice}–₹{row.prediction.suggestedMaxPrice}/kg</td>
                  <td className="px-4 py-3 font-medium">₹{row.prediction.expectedMedianPrice}/kg</td>
                  <td className="px-4 py-3">{row.lastReportDate}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
    
    </div>
  );
}
