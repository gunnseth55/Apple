import mongoose from 'mongoose';
import { randomUUID } from 'node:crypto';

const userSchema = new mongoose.Schema(
  {
    _id: { type: String, default: randomUUID },
    phone: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true, trim: true },
    role: { type: String, enum: ['MERCHANT', 'BUYER', 'ADMIN'], default: 'MERCHANT' },
    preferredLang: { type: String, default: 'hi' },
    passwordHash: { type: String, default: null, select: false },
  },
  { timestamps: { createdAt: true, updatedAt: false }, versionKey: false }
);

// Next.js development hot reload can keep the old compiled Mongoose model in
// memory after the schema changes. Drop that stale model so passwordHash is
// persisted on newly registered merchant accounts.
if (mongoose.models.User && !mongoose.models.User.schema.path('passwordHash')) {
  mongoose.deleteModel('User');
}

export default mongoose.models.User || mongoose.model('User', userSchema);
