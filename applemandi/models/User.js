import mongoose from 'mongoose';
import { randomUUID } from 'node:crypto';

const userSchema = new mongoose.Schema(
  {
    _id: { type: String, default: randomUUID },
    phone: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true, trim: true },
    role: { type: String, enum: ['MERCHANT', 'BUYER', 'ADMIN'], default: 'MERCHANT' },
    preferredLang: { type: String, default: 'hi' },
  },
  { timestamps: { createdAt: true, updatedAt: false }, versionKey: false }
);

export default mongoose.models.User || mongoose.model('User', userSchema);
