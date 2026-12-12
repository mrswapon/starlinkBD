// Checks the admin alert-settings form and the alert list query.
import { z } from 'zod';
import { ApiError } from '../../utils/ApiError.js';
import { EMAIL, BD_PHONE } from '../../utils/schema.js';

export const alertListQuery = z.object({ limit: z.coerce.number().int().min(1).max(100).default(20) }).strict();

// { emails: [], phones: [], events: { order|request|priceCheck: { email, sms } } }
export function parseAlertSettingsForm(body) {
  const emails = [...new Set((Array.isArray(body.emails) ? body.emails : []).map((e) => String(e).trim().toLowerCase()).filter(Boolean))];
  const phones = [...new Set((Array.isArray(body.phones) ? body.phones : []).map((p) => String(p).replace(/[\s-]/g, '')).filter(Boolean))];
  const badEmail = emails.find((e) => !EMAIL.test(e));
  if (badEmail) throw ApiError.badRequest('Check the email address: {value}', { field: 'emails', details: { value: badEmail } });
  const badPhone = phones.find((p) => !BD_PHONE.test(p));
  if (badPhone) throw ApiError.badRequest('Check the phone number: {value}', { field: 'phones', details: { value: badPhone } });
  if (emails.length > 10 || phones.length > 10) throw ApiError.badRequest('Up to 10 emails and 10 phone numbers.');
  const pick = (ev = {}) => ({ email: !!ev.email, sms: !!ev.sms });
  return { emails, phones, events: { order: pick(body.events?.order), request: pick(body.events?.request), priceCheck: pick(body.events?.priceCheck) } };
}
