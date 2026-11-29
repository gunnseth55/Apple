import mongoose from 'mongoose';
import { randomUUID } from 'node:crypto';

const workerSchema = new mongoose.Schema(
  {
    _id: { type: String, default: randomUUID },
    merchantId: { type: String, ref: 'Merchant', required: true },
    name: { type: String, required: true, trim: true },
    phone: { type: String, default: null, trim: true },
    wageType: { type: String, enum: ['DAILY', 'CONTRACT'], default: 'DAILY' },
    baseRate: { type: Number, required: true, min: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: { createdAt: true, updatedAt: false }, versionKey: false }
);

export default mongoose.models.Worker || mongoose.model('Worker', workerSchema);
