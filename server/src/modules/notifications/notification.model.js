// Customer order updates (website bell + email/SMS): received / confirmed / completed / cancelled.
import mongoose from 'mongoose';
import { baseOptions, text } from '../../utils/schema.js';

const schema = new mongoose.Schema(
  {
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true },
    order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true },
    orderNo: text(20, { required: true }),
    status: { type: String, enum: ['pending', 'confirmed', 'completed', 'cancelled'], required: true },
    reason: text(300),
    readAt: { type: Date, default: null },
    deliveries: {
      type: [new mongoose.Schema({ channel: { type: String, enum: ['email', 'sms'] }, status: { type: String, enum: ['queued', 'sent', 'failed'] }, at: { type: Date, default: Date.now } }, { _id: false })],
      default: [],
    },
  },
  baseOptions()
);

schema.index({ customer: 1, createdAt: -1 });

export const Notification = mongoose.models.Notification ?? mongoose.model('Notification', schema);
