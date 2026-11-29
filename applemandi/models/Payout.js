import mongoose from 'mongoose';
import { randomUUID } from 'node:crypto';

const payoutSchema = new mongoose.Schema(
  {
    _id: { type: String, default: randomUUID },
    workerId: { type: String, ref: 'Worker', required: true },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    totalDays: { type: Number, required: true, min: 0 },
    grossAmount: { type: Number, required: true, min: 0 },
    isPaid: { type: Boolean, default: false },
    paidAt: { type: Date, default: null },
  },
  { timestamps: { createdAt: true, updatedAt: false }, versionKey: false }
);

export default mongoose.models.Payout || mongoose.model('Payout', payoutSchema);
