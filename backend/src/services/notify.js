// Team alerts + customer notifications (backend.md §8.6, §8.7, Step 10).
// Called AFTER the order / request / price check is saved. Never throws.
// The emails / SMS go out in the background (services/delivery.js) and each result
// is recorded on the Alert / Notification (deliveries[]).
import mongoose from 'mongoose';
import { Alert } from '../modules/alerts/alert.model.js';
import { AlertSettings } from '../modules/alerts/alertSettings.model.js';
import { Notification } from '../modules/notifications/notification.model.js';
import { Settings } from '../modules/settings/settings.model.js';
import { config } from '../config/env.js';
import { sendMail } from './mailer.js';
import { sendSms, smsEnabled } from './sms.js';
import { deliver } from './delivery.js';
import { alertEmail, alertSms } from './emails/alert.email.js';
import { orderEmail, orderSms } from './emails/order.email.js';
import { logger } from '../utils/logger.js';

const adminUrl = (href) => (config.auth.adminPath ? `${config.appUrl.replace(/\/$/, '')}/${config.auth.adminPath}${href}` : '');

// type: 'order' | 'request' | 'priceCheck'; href is relative to the secret admin base
export async function createAlert({ type, title, detail, href, entityId }) {
  try {
    const settings = (await AlertSettings.findById('alerts')) ?? new AlertSettings();
    const ev = settings.events?.[type] ?? {};
    const emails = ev.email ? settings.emails : [];
    const phones = ev.sms && smsEnabled() ? settings.phones : []; // no SMS provider → email only
    const channels = [emails.length && 'email', phones.length && 'sms'].filter(Boolean);
    const alert = await Alert.create({ type, title, detail, href, entityId, channels });

    const mail = alertEmail({ type, title, detail, url: adminUrl(href) });
    const sms = alertSms({ type, title, detail });
    deliver(Alert, alert._id, [
      ...emails.map((to) => ({ channel: 'email', to, send: () => sendMail({ to, ...mail }) })),
      ...phones.map((to) => ({ channel: 'sms', to, send: () => sendSms(to, sms) })),
    ]);
    return alert;
  } catch (err) {
    logger.warn({ err: err.message, type }, 'could not create alert');
    return null;
  }
}

// Customer's website bell + email (+ SMS for confirmed / cancelled when CUSTOMER_SMS=true)
export async function notifyCustomer(order, status) {
  try {
    const n = await Notification.create({ customer: order.customer, order: order._id, orderNo: order.orderNo, status, reason: status === 'cancelled' ? order.cancelReason ?? '' : '' });
    // keep the last 50 per customer
    const old = await Notification.find({ customer: order.customer }, '_id').sort({ createdAt: -1 }).skip(50);
    if (old.length) await Notification.deleteMany({ _id: mongoose.trusted({ $in: old.map((x) => x._id) }) });

    const site = await Settings.findById('site', 'phone');
    const mail = orderEmail({ order, status, appUrl: config.appUrl, supportPhone: site?.phone ?? '' });
    const smsText = config.sms.customerSms && smsEnabled() ? orderSms(order, status) : null;
    deliver(Notification, n._id, [
      ...(order.email ? [{ channel: 'email', to: order.email, send: () => sendMail({ to: order.email, ...mail }) }] : []),
      ...(smsText && order.phone ? [{ channel: 'sms', to: order.phone, send: () => sendSms(order.phone, smsText) }] : []),
    ]);
  } catch (err) {
    logger.warn({ err: err.message }, 'could not create customer notification');
  }
}
