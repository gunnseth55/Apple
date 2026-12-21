import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import Attendance from '@/models/Attendance';
import Worker from '@/models/Worker';
import Merchant from '@/models/Merchant';
import { getMerchantSession } from '@/lib/merchant-auth';

const VALID_STATUSES = new Set(['PRESENT', 'HALF_DAY', 'ABSENT']);

export async function POST(req) {
  try {
    const session = getMerchantSession(req);
    if (!session) return NextResponse.json({ error: 'Sign in to your merchant account to save attendance.' }, { status: 401 });
    await connectToDatabase();
    const merchant = await Merchant.findOne({ userId: session.sub }).select('_id');
    if (!merchant) return NextResponse.json({ error: 'No shop profile is linked to this login.' }, { status: 404 });
    const merchantId = String(merchant._id);
    const { date, logs } = await req.json();
    const targetDate = new Date(`${date}T00:00:00.000Z`);
    if (!date || Number.isNaN(targetDate.getTime()) || !Array.isArray(logs)) {
      return NextResponse.json({ error: 'date string and logs array are required.' }, { status: 400 });
    }
    if (logs.some((log) => !log || !log.workerId || !VALID_STATUSES.has(log.status))) {
      return NextResponse.json({ error: 'Each log requires a workerId and valid attendance status.' }, { status: 400 });
    }
    if (logs.length === 0) return NextResponse.json({ success: true, count: 0 });

    const workerIds = [...new Set(logs.map(({ workerId }) => workerId))];
    const existingWorkers = await Worker.countDocuments({ _id: { $in: workerIds }, merchantId });
    if (existingWorkers !== workerIds.length) {
      return NextResponse.json({ error: 'One or more workers were not found.' }, { status: 404 });
    }
    await Promise.all(
      logs.map(({ workerId, status }) =>
        Attendance.updateOne(
          { workerId, date: targetDate },
          { $set: { status }, $setOnInsert: { workerId, date: targetDate } },
          { upsert: true }
        )
      )
    );
    return NextResponse.json({ success: true, count: logs.length });
  } catch (error) {
    console.error('Attendance save failed:', error);
    return NextResponse.json({ error: 'Failed to save attendance.' }, { status: 500 });
  }
}
