// One-time email codes (6 digits, hashed). 10 minutes, max 5 tries,
// one active code per email + purpose. Expired rows are removed by MongoDB (TTL).
import mongoose from 'mongoose';
import { baseOptions } from '../../utils/schema.js';

export const OTP_PURPOSES = ['verify_email', 'reset_password', 'admin_login', 'admin_reset'];

const schema = new mongoose.Schema(
  {
    email: { type: String, required: true, lowercase: true, trim: true },
    purpose: { type: String, enum: OTP_PURPOSES, required: true },
    codeHash: { type: String, required: true, select: false },
    attempts: { type: Number, default: 0 },
    expiresAt: { type: Date, required: true },
  },
  baseOptions(['codeHash'])
);

schema.index({ email: 1, purpose: 1 }, { unique: true });
schema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const Otp = mongoose.models.Otp ?? mongoose.model('Otp', schema);
