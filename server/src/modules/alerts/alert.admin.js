// /api/v1/admin/alerts (bell + Recent alerts), /admin/alerts/seen, /admin/alert-settings (super admin).
import { Router } from 'express';
import { z } from 'zod';
import { Alert } from './alert.model.js';
import { AlertSettings } from './alertSettings.model.js';
import { Admin } from '../admins/admin.model.js';
import { authorize } from '../../middlewares/authorize.js';
import { validate } from '../../middlewares/validate.js';
import { catchAsync } from '../../utils/catchAsync.js';
import { ok } from '../../utils/ApiResponse.js';
import { ApiError } from '../../utils/ApiError.js';
import { audit } from '../../utils/audit.js';
import { EMAIL, BD_PHONE } from '../../utils/schema.js';
import { smsEnabled } from '../../utils/sms.js';
import { config } from '../../config/env.js';

export const alertAdmin = Router();

const alertJson = (a) => ({
  id: String(a._id), type: a.type, title: a.title, detail: a.detail, href: a.href, channels: a.channels, createdAt: a.createdAt,
  // what was sent: [{ channel, status: queued|sent|failed, error }] (addresses kept out of the list)
  deliveries: (a.deliveries ?? []).map((d) => ({ channel: d.channel, status: d.status, error: d.error })),
});

// { items, seenAt } — seenAt = when this admin last opened the bell
alertAdmin.get(
  '/alerts',
  validate({ query: z.object({ limit: z.coerce.number().int().min(1).max(100).default(20) }).strict() }),
  catchAsync(async (req, res) => {
    const items = await Alert.find().sort({ createdAt: -1 }).limit(req.valid.query.limit);
    ok(res, { items: items.map(alertJson), seenAt: req.admin.alertsSeenAt });
  })
);

alertAdmin.post(
  '/alerts/seen',
  catchAsync(async (req, res) => {
    const seenAt = new Date();
    await Admin.updateOne({ _id: req.admin._id }, { alertsSeenAt: seenAt });
    ok(res, { seenAt });
  })
);

const settingsJson = (s) => ({ emails: s.emails, phones: s.phones, events: s.events, updatedAt: s.updatedAt ?? null, smsEnabled: smsEnabled(), emailEnabled: config.mail.enabled });

alertAdmin.get(
  '/alert-settings',
  authorize('super_admin'),
  catchAsync(async (req, res) => ok(res, settingsJson((await AlertSettings.findById('alerts')) ?? new AlertSettings())))
);

alertAdmin.put(
  '/alert-settings',
  authorize('super_admin'),
  catchAsync(async (req, res) => {
    const body = req.body ?? {};
    const emails = [...new Set((Array.isArray(body.emails) ? body.emails : []).map((e) => String(e).trim().toLowerCase()).filter(Boolean))];
    const phones = [...new Set((Array.isArray(body.phones) ? body.phones : []).map((p) => String(p).replace(/[\s-]/g, '')).filter(Boolean))];
    const badEmail = emails.find((e) => !EMAIL.test(e));
    if (badEmail) throw ApiError.badRequest('Check the email address: {value}', { field: 'emails', details: { value: badEmail } });
    const badPhone = phones.find((p) => !BD_PHONE.test(p));
    if (badPhone) throw ApiError.badRequest('Check the phone number: {value}', { field: 'phones', details: { value: badPhone } });
    if (emails.length > 10 || phones.length > 10) throw ApiError.badRequest('Up to 10 emails and 10 phone numbers.');
    const pick = (ev = {}) => ({ email: !!ev.email, sms: !!ev.sms });
    const doc = (await AlertSettings.findById('alerts')) ?? new AlertSettings({ _id: 'alerts' });
    doc.set({ emails, phones, events: { order: pick(body.events?.order), request: pick(body.events?.request), priceCheck: pick(body.events?.priceCheck) } });
    await doc.save();
    await audit(req, 'Updated alert settings', { entity: 'alerts', entityId: 'alerts', summary: `${emails.length} email · ${phones.length} SMS` });
    ok(res, settingsJson(doc));
  })
);
