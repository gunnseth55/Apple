'use client';
import Link from "next/link"
import { useState, useEffect, useCallback } from 'react';

export default function WorkerManagementPage() {
  const [merchant, setMerchant] = useState(null);
  const [merchantLoading, setMerchantLoading] = useState(true);
  const [merchantError, setMerchantError] = useState('');
  const [workers, setWorkers] = useState([]);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [attendanceMap, setAttendanceMap] = useState({});
  const [payroll, setPayroll] = useState(null);

  // New worker form state
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newWageType, setNewWageType] = useState('DAILY');
  const [newRate, setNewRate] = useState('500');

  useEffect(() => {
    let active = true;
    async function loadMerchantAccount() {
      try {
        const response = await fetch('/api/merchant/account', { cache: 'no-store' });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || 'Sign in to your merchant account to manage workers.');
        if (active) setMerchant(result.data);
      } catch (error) {
        if (active) setMerchantError(error.message || 'Could not load your merchant account.');
      } finally {
        if (active) setMerchantLoading(false);
      }
    }
    loadMerchantAccount();
    return () => { active = false; };
  }, []);

  const fetchWorkers = useCallback(async () => {
    const res = await fetch('/api/workers', { cache: 'no-store' });
    const data = await res.json();
    if (data?.data) {
      setWorkers(data.data);
      // Initialize default attendance to PRESENT
      const initial = {};
      data.data.forEach((w) => {
        initial[w.id] = 'PRESENT';
      });
      setAttendanceMap(initial);
    }
  }, []);

  // Fetch 30-day payroll summary
  const fetchPayroll = useCallback(async () => {
    const today = new Date();
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(today.getDate() - 30);

    const start = thirtyDaysAgo.toISOString().split('T')[0];
    const end = today.toISOString().split('T')[0];

    const res = await fetch(`/api/workers/payout?startDate=${start}&endDate=${end}`, { cache: 'no-store' });
    const data = await res.json();
    if (data?.workers) setPayroll(data);
  }, []);

  useEffect(() => {
    if (!merchant) return;
    const timeout = window.setTimeout(() => {
      fetchWorkers();
      fetchPayroll();
    }, 0);
    return () => window.clearTimeout(timeout);
  }, [merchant, fetchWorkers, fetchPayroll]);

  // Add Worker
  const handleAddWorker = async (e) => {
    e.preventDefault();
    if (!merchant) return;

    const res = await fetch('/api/workers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: newName,
        phone: newPhone,
        wageType: newWageType,
        baseRate: Number(newRate),
      }),
    });

    if (res.ok) {
      setNewName('');
      setNewPhone('');
      fetchWorkers();
      fetchPayroll();
    }
  };

  // Save Attendance
  const handleSaveAttendance = async () => {
    const logs = Object.entries(attendanceMap).map(([workerId, status]) => ({
      workerId,
      status,
    }));

    const res = await fetch('/api/workers/attendance', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ date: selectedDate, logs }),
    });

    if (res.ok) {
      alert('Attendance saved successfully!');
      fetchPayroll();
    }
  };

  // Export Payroll to CSV
  const handleExportCSV = () => {
    if (!payroll || !payroll.workers.length) return;

    const headers = ['Worker Name,Phone,Wage Type,Base Rate (₹),Present Days,Half Days,Absent Days,Billable Days,Gross Payout (₹)'];
    const rows = payroll.workers.map((w) =>
      `"${w.name}","${w.phone}","${w.wageType}",${w.baseRate},${w.presentDays},${w.halfDays},${w.absentDays},${w.billableDays},${w.grossPayout}`
    );

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers, ...rows].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `payroll_${merchant?.id ?? 'merchant'}_${selectedDate}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (merchantLoading) {
    return <main className="min-h-screen bg-[#f3f7f0] px-5 py-10 text-slate-500"><div className="mx-auto max-w-6xl"><Link href="/" className="text-xs font-bold tracking-[0.16em] text-emerald-900">HOME</Link><div className="mt-8 h-40 animate-pulse rounded-3xl bg-gradient-to-br from-emerald-100 to-lime-50" /><p className="mt-5">Loading your merchant workspace…</p></div></main>;
  }

  if (!merchant) {
    return (
      <main className="min-h-screen bg-[#f3f7f0] px-5 py-8">
        <div className="mx-auto max-w-2xl"><Link href="/" className="inline-flex rounded-full border border-emerald-200 bg-white px-4 py-2 text-xs font-bold tracking-[0.16em] text-emerald-900 hover:bg-emerald-50">HOME</Link>
        <div className="mt-6 rounded-3xl border border-emerald-900/10 bg-gradient-to-br from-emerald-100 via-lime-50 to-white p-6 sm:p-8">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-800">Worker operations</p>
          <h1 className="mt-2 text-2xl font-semibold text-emerald-950">Merchant sign-in required</h1>
          <p className="mt-2 text-sm text-emerald-950/70">{merchantError || 'Sign in to manage your workers.'}</p>
          <Link href="/merchant/account" className="mt-4 inline-block rounded-xl bg-emerald-800 px-4 py-3 text-sm font-semibold text-white hover:bg-emerald-900">Sign in</Link>
        </div></div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f3f7f0] px-4 py-5 sm:px-6 sm:py-8">
     <div className="mx-auto max-w-6xl">
      <Link href="/" className="inline-flex rounded-full border border-emerald-200 bg-white px-4 py-2 text-xs font-bold tracking-[0.16em] text-emerald-900 transition hover:border-emerald-400 hover:bg-emerald-50">HOME</Link>
      <header className="relative isolate mt-6 overflow-hidden rounded-3xl border border-emerald-900/10 bg-gradient-to-br from-emerald-100 via-lime-50 to-white px-6 py-8 shadow-sm sm:px-10 sm:py-10">
        <div className="pointer-events-none absolute -right-10 -top-20 z-0 h-64 w-64 rounded-full bg-lime-200/40 blur-3xl" />
        <div className="relative z-10 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div><p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-800">Merchant workspace</p><h1 className="mt-2 text-3xl font-bold tracking-tight text-emerald-950 sm:text-4xl">Workers &amp; payroll</h1><p className="mt-3 max-w-2xl text-sm leading-6 text-emerald-950/70">Keep track of daily attendance and review wage totals for your team.</p></div>
          <div className="w-fit rounded-2xl border border-emerald-900/10 bg-white/75 px-4 py-3 text-sm text-emerald-950 shadow-sm"><span className="block text-xs font-medium text-emerald-800/70">Managing workers for</span><strong className="mt-1 block">{merchant.shopName}</strong><span className="text-xs">{merchant.district}</span></div>
        </div>
      </header>

      {/* Grid: Register Worker & Attendance Logger */}
      <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-[minmax(17rem,0.8fr)_minmax(0,1.5fr)]">
        {/* Add Worker Card */}
        <div className="rounded-2xl border border-emerald-900/10 bg-gradient-to-b from-white to-emerald-50/70 p-5 shadow-sm sm:p-6">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-700">Team</p>
          <h2 className="mb-4 mt-1 text-xl font-bold text-slate-900">Add a worker</h2>
          <form onSubmit={handleAddWorker} className="flex flex-col gap-2.5">
            <input
              type="text"
              placeholder="Worker Name"
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="rounded-xl border border-emerald-950/15 bg-white px-3.5 py-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-emerald-600 focus:ring-4 focus:ring-emerald-100"
            />
            <input
              type="tel"
              placeholder="Phone (optional)"
              value={newPhone}
              onChange={(e) => setNewPhone(e.target.value)}
              className="rounded-xl border border-emerald-950/15 bg-white px-3.5 py-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-emerald-600 focus:ring-4 focus:ring-emerald-100"
            />
            <select
              value={newWageType}
              onChange={(e) => setNewWageType(e.target.value)}
              className="rounded-xl border border-emerald-950/15 bg-white px-3.5 py-3 text-sm outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-100"
            >
              <option value="DAILY">Daily Wage</option>
              <option value="CONTRACT">Contract Rate</option>
            </select>
            <input
              type="number"
              placeholder="Base Rate (₹/day)"
              required
              value={newRate}
              onChange={(e) => setNewRate(e.target.value)}
              className="rounded-xl border border-emerald-950/15 bg-white px-3.5 py-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-emerald-600 focus:ring-4 focus:ring-emerald-100"
            />
            <button
              type="submit"
              className="mt-1 rounded-xl bg-emerald-800 px-4 py-3 text-sm font-bold text-white transition hover:bg-emerald-900 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-emerald-200"
            >
              Add Worker
            </button>
          </form>
        </div>

        {/* Daily Attendance Card */}
        <div className="rounded-2xl border border-emerald-900/10 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div><p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-700">Record keeping</p><h2 className="mt-1 text-xl font-bold text-slate-900">Daily attendance</h2></div>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              aria-label="Attendance date"
              className="rounded-xl border border-emerald-950/15 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-100"
            />
          </div>

          {workers.length === 0 ? (
            <p className="rounded-xl bg-emerald-50 p-4 text-sm text-emerald-950/70">No workers registered yet. Add a worker to start recording attendance.</p>
          ) : (
            <div className="flex flex-col gap-2">
              {workers.map((w) => {
                const currentStatus = attendanceMap[w.id] || 'PRESENT';
                return (
                  <div
                    key={w.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-900/10 bg-emerald-50/60 px-3.5 py-3"
                  >
                    <div>
                      <div className="font-semibold text-sm">{w.name}</div>
                      <div className="text-xs text-slate-500">₹{w.baseRate}/{w.wageType.toLowerCase()}</div>
                    </div>
                    <div className="flex gap-1">
                      {['PRESENT', 'HALF_DAY', 'ABSENT'].map((status) => {
                        const isSelected = currentStatus === status;
                        const label = status === 'PRESENT' ? 'P' : status === 'HALF_DAY' ? '½' : 'A';
                        const activeClass = status === 'PRESENT' ? 'bg-emerald-700 text-white' : status === 'HALF_DAY' ? 'bg-amber-500 text-white' : 'bg-rose-600 text-white';

                        return (
                          <button
                            key={status}
                            type="button"
                            aria-label={`${w.name}: ${status.replace('_', ' ').toLowerCase()}`}
                            aria-pressed={isSelected}
                            onClick={() => setAttendanceMap({ ...attendanceMap, [w.id]: status })}
                            className={`h-9 w-9 cursor-pointer rounded-lg border font-bold transition ${isSelected ? `${activeClass} border-transparent shadow-sm` : 'border-slate-200 bg-white text-slate-500 hover:border-emerald-300 hover:text-emerald-800'}`}
                          >
                            {label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}

              <button
                onClick={handleSaveAttendance}
                className="mt-2 rounded-xl bg-emerald-800 px-4 py-3 text-sm font-bold text-white transition hover:bg-emerald-900 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-emerald-200"
              >
                Save {selectedDate} Attendance
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Payroll Statement Card */}
      <section className="mt-5 rounded-2xl border border-emerald-900/10 bg-gradient-to-b from-white to-emerald-50/40 p-5 shadow-sm sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-700">Wages</p>
            <h2 className="mt-1 text-xl font-bold text-slate-900">Payroll summary <span className="text-sm font-medium text-slate-500">· last 30 days</span></h2>
            <div className="mt-2 text-sm text-slate-600">
              Total accrued payout:{' '}
              <span className="font-bold text-emerald-900">
                ₹{payroll ? payroll.totalPayout.toLocaleString('en-IN') : 0}
              </span>
            </div>
          </div>
          <button
            onClick={handleExportCSV}
            className="rounded-xl border border-emerald-900/15 bg-white px-4 py-2.5 text-sm font-semibold text-emerald-900 transition hover:bg-emerald-50"
          >
             Export CSV
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-[640px] w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-emerald-900/15 text-xs uppercase tracking-wide text-emerald-900/70">
                <th className="p-3">Worker</th>
                <th className="p-3">Rate</th>
                <th className="p-3">Full / Half / Absent</th>
                <th className="p-3">Billable days</th>
                <th className="p-3 text-right">Gross payout</th>
              </tr>
            </thead>
            <tbody>
              {payroll?.workers?.map((row) => (
                <tr key={row.id} className="border-b border-emerald-900/10 last:border-0 hover:bg-emerald-50/50">
                  <td className="px-3 py-3 font-semibold text-slate-900">{row.name}</td>
                  <td className="px-3 py-3 text-slate-600">₹{row.baseRate}</td>
                  <td className="px-3 py-3 text-slate-600">{row.presentDays}P / {row.halfDays}H / {row.absentDays}A</td>
                  <td className="px-3 py-3 text-slate-600">{row.billableDays} days</td>
                  <td className="px-3 py-3 text-right font-bold text-emerald-800">
                    ₹{row.grossPayout.toLocaleString('en-IN')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!payroll?.workers?.length && <p className="mt-3 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-950/70">Payroll totals will appear here once workers and attendance are recorded.</p>}
      </section>
     </div>
    </main>
  );
}
