// Website customers (separate from admins — a customer can never become an admin by a bug).
import mongoose from 'mongoose';
import { baseOptions, text, EMAIL } from '../../utils/schema.js';

const schema = new mongoose.Schema(
  {
    name: text(80, { required: true }),
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 120, match: EMAIL },
    phone: text(20),
    passwordHash: { type: String, select: false }, // argon2; never returned
    emailVerified: { type: Boolean, default: false },
    status: { type: String, enum: ['active', 'blocked'], default: 'active', index: true },
    district: text(60),
    lastLoginAt: { type: Date, default: null },
    passwordChangedAt: { type: Date, default: null, select: false }, // reset links issued before this are void
  },
  baseOptions(['passwordHash', 'passwordChangedAt'])
);

schema.index({ createdAt: -1 });

export const Customer = mongoose.models.Customer ?? mongoose.model('Customer', schema);
