import mongoose from 'mongoose';
import { randomUUID } from 'node:crypto';

const attendanceSchema = new mongoose.Schema(
  {
    _id: { type: String, default: randomUUID },
    workerId: { type: String, ref: 'Worker', required: true },
    date: { type: Date, required: true },
    status: { type: String, enum: ['PRESENT', 'HALF_DAY', 'ABSENT'], default: 'PRESENT' },
    loggedAt: { type: Date, default: Date.now },
  },
  { versionKey: false }
);

attendanceSchema.index({ workerId: 1, date: 1 }, { unique: true });

export default mongoose.models.Attendance || mongoose.model('Attendance', attendanceSchema);
