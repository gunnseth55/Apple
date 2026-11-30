import mongoose from 'mongoose';
import { randomUUID } from 'node:crypto';

const merchantSchema = new mongoose.Schema(
  {
    _id: { type: String, default: randomUUID },
    userId: { type: String, ref: 'User', required: true, unique: true },
    shopName: { type: String, required: true, trim: true },
    profileImageUrl: { type: String, default: null },
    profileImagePublicId: { type: String, default: null },
    district: { type: String, required: true, trim: true },
    state: { type: String, required: true, trim: true },
    pincode: { type: String, required: true, trim: true },
    latitude: { type: Number, default: null },
    longitude: { type: Number, default: null },
    rating: { type: Number, default: 0 },
    totalReviews: { type: Number, default: 0 },
  },
  { timestamps: { createdAt: true, updatedAt: false }, versionKey: false }
);

export default mongoose.models.Merchant || mongoose.model('Merchant', merchantSchema);
