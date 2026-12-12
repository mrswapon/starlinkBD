// One row per signed-in device (refresh token). Deleting all of an owner's rows
// = "sign out everywhere". MongoDB removes expired rows itself (TTL index).
import mongoose from 'mongoose';
import { baseOptions } from '../../utils/schema.js';

const schema = new mongoose.Schema(
  {
    ownerType: { type: String, enum: ['customer', 'admin'], required: true },
    owner: { type: mongoose.Schema.Types.ObjectId, required: true, refPath: 'ownerModel' },
    ownerModel: { type: String, enum: ['Customer', 'Admin'], required: true },
    refreshTokenHash: { type: String, required: true, select: false },
    // the token it replaced: if THAT one is used again, it was stolen → end all sessions
    previousTokenHash: { type: String, default: null, select: false },
    userAgent: { type: String, maxlength: 300, default: '' },
    ip: { type: String, maxlength: 64, default: '' },
    expiresAt: { type: Date, required: true },
  },
  baseOptions(['refreshTokenHash', 'previousTokenHash'])
);

schema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
schema.index({ ownerType: 1, owner: 1 });
schema.index({ refreshTokenHash: 1 });
schema.index({ previousTokenHash: 1 }, { sparse: true });

export const Session = mongoose.models.Session ?? mongoose.model('Session', schema);
