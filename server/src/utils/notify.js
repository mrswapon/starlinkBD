// Team alerts + customer notifications (backend.md §8.6, §8.7).
// Called AFTER the order / request / price check is saved. Never throws.
// Step 10 adds the actual email / SMS sending (deliveries[]).
import mongoose from 'mongoose';
import { Alert } from '../modules/alerts/alert.model.js';
import { AlertSettings } from '../modules/alerts/alertSettings.model.js';
import { Notification } from '../modules/notifications/notification.model.js';
import { logger } from './logger.js';

// type: 'order' | 'request' | 'priceCheck'; href is relative to the secret admin base
export async function createAlert({ type, title, detail, href, entityId }) {
  try {
    const settings = (await AlertSettings.findById('alerts')) ?? new AlertSettings();
    const ev = settings.events?.[type] ?? {};
    const channels = [ev.email && settings.emails.length && 'email', ev.sms && settings.phones.length && 'sms'].filter(Boolean);
    return await Alert.create({ type, title, detail, href, entityId, channels });
  } catch (err) {
    logger.warn({ err: err.message, type }, 'could not create alert');
    return null;
  }
}

// Customer's website bell: order received / confirmed / completed / cancelled
export async function notifyCustomer(order, status) {
  try {
    await Notification.create({ customer: order.customer, order: order._id, orderNo: order.orderNo, status, reason: status === 'cancelled' ? order.cancelReason ?? '' : '' });
    // keep the last 50 per customer
    const old = await Notification.find({ customer: order.customer }, '_id').sort({ createdAt: -1 }).skip(50);
    if (old.length) await Notification.deleteMany({ _id: mongoose.trusted({ $in: old.map((n) => n._id) }) });
  } catch (err) {
    logger.warn({ err: err.message }, 'could not create customer notification');
  }
}
