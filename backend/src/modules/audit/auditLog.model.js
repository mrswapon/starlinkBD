// What each admin changed, and when (Admins → activity). Kept 1 year.
import mongoose from 'mongoose';
import { text } from '../../utils/schema.js';

const schema = new mongoose.Schema(
  {
    admin: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin', default: null },
    adminName: text(80),
    action: text(80, { required: true }), // e.g. 'Updated order status'
    entity: text(40), // 'order', 'product', …
    entityId: { type: String, default: '' },
    summary: text(300), // e.g. 'SB-1043 → confirmed'
    changes: { type: mongoose.Schema.Types.Mixed, default: null },
    ip: text(64),
    at: { type: Date, default: Date.now },
  },
  { versionKey: false, toJSON: { virtuals: true, versionKey: false, transform: (_d, r) => { r.id = String(r._id); delete r._id; return r; } } }
);

schema.index({ at: -1 });
schema.index({ at: 1 }, { expireAfterSeconds: 365 * 24 * 3600 });

export const AuditLog = mongoose.models.AuditLog ?? mongoose.model('AuditLog', schema);
