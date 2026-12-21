import mongoose from 'mongoose';
import { randomUUID } from 'node:crypto';

const orderSchema = new mongoose.Schema(
  {
    _id: { type: String, default: randomUUID },
    merchantId: { type: String, ref: 'Merchant', required: true, index: true },
    listingId: { type: String, ref: 'Listing', required: true },
    buyerName: { type: String, required: true, trim: true },
    buyerPhone: { type: String, required: true, trim: true },
    buyerNote: { type: String, default: '', trim: true, maxlength: 1000 },
    variety: { type: String, required: true, trim: true },
    market: { type: String, default: '', trim: true },
    grade: { type: String, default: '', trim: true },
    quantity: { type: Number, required: true, min: 0 },
    unit: { type: String, required: true },
    unitPrice: { type: Number, required: true, min: 0 },
    totalPrice: { type: Number, required: true, min: 0 },
    status: { type: String, enum: ['PENDING', 'ACCEPTED', 'REJECTED', 'COMPLETED'], default: 'PENDING', index: true },
  },
  { timestamps: true, versionKey: false }
);

export default mongoose.models.Order || mongoose.model('Order', orderSchema);
