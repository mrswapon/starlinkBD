// SMS through a Bangladeshi gateway (SMS_PROVIDER in backend/.env).
//   ''          SMS off — callers check smsEnabled() first
//   log         prints the SMS in the server log (testing)
//   bulksmsbd   https://bulksmsbd.net  (API key + approved sender ID)
//   sslwireless https://smsplus.sslwireless.com  (API token + SID)
// Check the provider's current API docs when you open the account — URLs and
// response codes below are the ones they publish today.
import crypto from 'node:crypto';
import { config } from '../config/env.js';
import { logger } from '../utils/logger.js';

export const smsEnabled = () => Boolean(config.sms.provider);

// 01712345678 / +8801712345678 → 8801712345678
export function bdNumber(phone) {
  const digits = String(phone ?? '').replace(/\D/g, '');
  if (/^01[3-9]\d{8}$/.test(digits)) return `88${digits}`;
  if (/^8801[3-9]\d{8}$/.test(digits)) return digits;
  return null;
}

// Throws on failure (the delivery queue retries and records the error)
export async function sendSms(phone, text) {
  const to = bdNumber(phone);
  if (!to) throw new Error(`not a Bangladeshi mobile number: ${phone}`);
  const { provider, apiKey, senderId } = config.sms;

  if (provider === 'log') {
    logger.warn({ to: `…${to.slice(-4)}` }, `📱 [SMS not sent — SMS_PROVIDER=log] ${text}`);
    return { id: 'logged' };
  }

  if (provider === 'bulksmsbd') {
    const url = new URL('https://bulksmsbd.net/api/smsapi');
    url.search = new URLSearchParams({ api_key: apiKey, type: 'text', number: to, senderid: senderId, message: text }).toString();
    const res = await fetch(url, { method: 'GET', signal: AbortSignal.timeout(15_000) });
    const body = await res.json().catch(() => ({}));
    // BulkSMSBD answers 202 in response_code when the SMS was accepted
    if (!res.ok || Number(body.response_code) !== 202) throw new Error(`bulksmsbd: ${body.error_message ?? body.success_message ?? res.status}`);
    return { id: String(body.message_id ?? '') };
  }

  if (provider === 'sslwireless') {
    const res = await fetch('https://smsplus.sslwireless.com/api/v3/send-sms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ api_token: apiKey, sid: senderId, msisdn: to, sms: text, csms_id: crypto.randomUUID().replace(/-/g, '').slice(0, 20) }),
      signal: AbortSignal.timeout(15_000),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok || String(body.status).toUpperCase() !== 'SUCCESS') throw new Error(`sslwireless: ${body.error_message ?? body.status_code ?? res.status}`);
    return { id: String(body.smsinfo?.[0]?.reference_id ?? '') };
  }

  throw new Error('SMS is not set up (SMS_PROVIDER is empty)');
}
