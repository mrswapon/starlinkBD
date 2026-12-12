// Admin panel users. No public sign-up: the first super admin comes from the seed,
// everyone else is invited (backend.md §6.5).
import mongoose from 'mongoose';
import { baseOptions, text, EMAIL } from '../../utils/schema.js';

export const ADMIN_ROLES = ['super_admin', 'admin'];

const schema = new mongoose.Schema(
  {
    name: text(80, { required: true }),
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 120, match: EMAIL },
    passwordHash: { type: String, select: false },
    role: { type: String, enum: ADMIN_ROLES, default: 'admin' },
    status: { type: String, enum: ['invited', 'active', 'disabled'], default: 'invited', index: true },
    inviteTokenHash: { type: String, select: false },
    inviteExpiresAt: { type: Date, select: false },
    failedLogins: { type: Number, default: 0, select: false },
    lockedUntil: { type: Date, default: null, select: false },
    lastLoginAt: { type: Date, default: null },
    passwordChangedAt: { type: Date, default: null, select: false }, // reset links issued before this are void
    alertsSeenAt: { type: Date, default: null }, // admin bell: alerts newer than this are unread
  },
  baseOptions(['passwordHash', 'inviteTokenHash', 'inviteExpiresAt', 'failedLogins', 'lockedUntil', 'passwordChangedAt'])
);

export const Admin = mongoose.models.Admin ?? mongoose.model('Admin', schema);
