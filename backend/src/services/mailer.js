// Sends email through your SMTP server (settings in backend/.env → SMTP_*).
//   await sendMail({ to, subject, text, html })
// Development without SMTP_HOST: the email is printed in the log instead of sent,
// so you can still read OTP codes while building.
// Rule (backend.md Step 10): send AFTER the database write succeeds; a failed
// email must never break the request that caused it — log it and move on.
import nodemailer from 'nodemailer';
import { config } from '../config/env.js';
import { logger } from '../utils/logger.js';

let transport = null;

function getTransport() {
  if (!config.mail.enabled) return null;
  transport ??= nodemailer.createTransport({
    host: config.mail.host,
    port: config.mail.port,
    secure: config.mail.secure, // true: TLS on connect (465) · false: STARTTLS (587)
    auth: config.mail.user ? { user: config.mail.user, pass: config.mail.pass } : undefined,
    requireTLS: !config.mail.secure && config.isProd, // never send in plain text in production
    pool: true, // reuse connections
    maxConnections: 3,
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
  });
  return transport;
}

// Checks the SMTP login without sending anything (used by `npm run check`)
export async function verifyMail() {
  const t = getTransport();
  if (!t) return { ok: false, reason: 'SMTP_HOST is empty — emails are only printed in the log' };
  await t.verify();
  return { ok: true };
}

export async function sendMail({ to, subject, text, html }) {
  const t = getTransport();
  if (!t) {
    // dev fallback: show the email so the OTP can still be used
    logger.warn({ to, subject }, `✉  [email not sent — SMTP_HOST empty]\n${text}`);
    return { messageId: 'logged', logged: true };
  }
  const info = await t.sendMail({ from: config.mail.from, replyTo: config.mail.replyTo, to, subject, text, html });
  logger.info({ to, subject, messageId: info.messageId }, 'email sent');
  return info;
}

export function closeMail() {
  transport?.close();
  transport = null;
}
