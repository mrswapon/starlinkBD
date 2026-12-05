// Team alerts: new order / support request / price check (admin bell + email/SMS).
// deliveries = what was sent to whom (filled in Step 10). Kept 90 days.
import mongoose from 'mongoose';
import { baseOptions, text } from '../../utils/schema.js';

export const ALERT_TYPES = ['order', 'request', 'priceCheck'];

const deliverySchema = new mongoose.Schema(
  { channel: { type: String, enum: ['email', 'sms'], required: true }, to: text(120), status: { type: String, enum: ['queued', 'sent', 'failed'], default: 'queued' }, error: text(300), at: { type: Date, default: Date.now } },
  { _id: false }
);

const schema = new mongoose.Schema(
  {
    type: { type: String, enum: ALERT_TYPES, required: true },
    title: text(120),
    detail: text(200),
    href: text(200), // admin path, relative to the secret admin base
    entityId: { type: mongoose.Schema.Types.ObjectId, default: null },
    channels: { type: [{ type: String, enum: ['email', 'sms'] }], default: [] },
    deliveries: { type: [deliverySchema], default: [] },
  },
  baseOptions()
);

schema.index({ createdAt: -1 });
schema.index({ createdAt: 1 }, { expireAfterSeconds: 90 * 24 * 3600 });

export const Alert = mongoose.models.Alert ?? mongoose.model('Alert', schema);
