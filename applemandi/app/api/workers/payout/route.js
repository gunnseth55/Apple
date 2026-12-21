import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import Attendance from '@/models/Attendance';
import Worker from '@/models/Worker';
import Merchant from '@/models/Merchant';
import { getMerchantSession } from '@/lib/merchant-auth';

export async function GET(req) {
  try {
    const session = getMerchantSession(req);
    if (!session) return NextResponse.json({ error: 'Sign in to your merchant account to view payroll.' }, { status: 401 });
    await connectToDatabase();
    const { searchParams } = new URL(req.url);
    const merchant = await Merchant.findOne({ userId: session.sub }).select('_id');
    if (!merchant) return NextResponse.json({ error: 'No shop profile is linked to this login.' }, { status: 404 });
    const merchantId = String(merchant._id);
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    if (!startDate || !endDate) {
      return NextResponse.json({ error: 'startDate and endDate query parameters are required.' }, { status: 400 });
    }
    const start = new Date(`${startDate}T00:00:00.000Z`);
    const end = new Date(`${endDate}T23:59:59.999Z`);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || start > end) {
      return NextResponse.json({ error: 'A valid date range is required.' }, { status: 400 });
    }

    const workers = await Worker.find({ merchantId, isActive: true }).sort({ createdAt: 1 }).lean();
    const attendance = await Attendance.find({
      workerId: { $in: workers.map(({ _id }) => _id) },
      date: { $gte: start, $lte: end },
    }).lean();
    const attendanceByWorker = new Map();
    for (const entry of attendance) {
      const entries = attendanceByWorker.get(entry.workerId) || [];
      entries.push(entry);
      attendanceByWorker.set(entry.workerId, entries);
    }
    const summary = workers.map((worker) => {
      const entries = attendanceByWorker.get(worker._id) || [];
      const presentDays = entries.filter(({ status }) => status === 'PRESENT').length;
      const halfDays = entries.filter(({ status }) => status === 'HALF_DAY').length;
      const absentDays = entries.filter(({ status }) => status === 'ABSENT').length;
      const billableDays = presentDays + halfDays * 0.5;
      return {
        id: String(worker._id), name: worker.name, phone: worker.phone || 'N/A',
        wageType: worker.wageType, baseRate: worker.baseRate, presentDays, halfDays,
        absentDays, billableDays, grossPayout: billableDays * worker.baseRate,
      };
    });
    return NextResponse.json({
      period: { startDate, endDate },
      totalPayout: summary.reduce((total, worker) => total + worker.grossPayout, 0),
      workers: summary,
    });
  } catch (error) {
    console.error('Payroll summary failed:', error);
    return NextResponse.json({ error: 'Failed to calculate payroll.' }, { status: 500 });
  }
}
