import mongoose from 'mongoose';
import { randomUUID } from 'node:crypto';

const listingSchema = new mongoose.Schema(
  {
    _id: { type: String, default: randomUUID },
    merchantId: { type: String, ref: 'Merchant', required: true },
    cropType: { type: String, required: true, trim: true },
    variety: { type: String, required: true, trim: true },
    market: { type: String, required: true, trim: true },
    grade: { type: String, required: true, trim: true },
    quantity: { type: Number, required: true, min: 0 },
    unit: { type: String, default: 'kg' },
    askingPricePerUnit: { type: Number, required: true, min: 0 },
    suggestedMinPrice: { type: Number, default: null },
    suggestedMaxPrice: { type: Number, default: null },
    status: {
      type: String,
      enum: ['ACTIVE', 'DRAFT', 'SOLD_OUT', 'FLAGGED_ANOMALY'],
      default: 'ACTIVE',
    },
  },
  { timestamps: true, versionKey: false }
);

listingSchema.index({ cropType: 1, variety: 1, merchantId: 1 });

export default mongoose.models.Listing || mongoose.model('Listing', listingSchema);
