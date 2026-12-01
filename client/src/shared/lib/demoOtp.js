// ─────────────────────────────────────────────────────────────────────────────
// DEMO ONE-TIME CODES — browser-only stand-in until the API sends real emails.
// Used by the user and admin demo auth services. Remove in Phase 4.
// The real server must: hash codes, expire them (10 min), limit attempts and
// rate-limit resends. Codes must NEVER be sent to the browser.
// ─────────────────────────────────────────────────────────────────────────────

export const OTP_LENGTH = 6;
export const RESEND_SECONDS = 60;
export const DEMO_CODE_EVENT = 'sb-demo-code';

const KEY = 'sb_demo_otp';
const TTL_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 5;

export const delay = (ms = 450) => new Promise((r) => setTimeout(r, ms));
export const normEmail = (email) => email.trim().toLowerCase();

export function fail(message, code) {
  const e = new Error(message);
  e.code = code;
  return e;
}

export function readStore(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

export function writeStore(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage blocked */
  }
}

const id = (purpose, email) => `${purpose}:${normEmail(email)}`;

export function issueOtp(purpose, email) {
  const code = String(Math.floor(100000 + Math.random() * 900000));
  writeStore(KEY, { ...readStore(KEY, {}), [id(purpose, email)]: { code, expires: Date.now() + TTL_MS, attempts: 0 } });
  window.dispatchEvent(new Event(DEMO_CODE_EVENT));
}

export function checkOtp(purpose, email, code) {
  const all = readStore(KEY, {});
  const k = id(purpose, email);
  const otp = all[k];
  if (!otp || otp.expires < Date.now()) throw fail('This code has expired. Please request a new one.', 'OTP_EXPIRED');
  if (otp.attempts >= MAX_ATTEMPTS) throw fail('Too many wrong attempts. Please request a new code.', 'OTP_LOCKED');
  if (otp.code !== code) {
    all[k] = { ...otp, attempts: otp.attempts + 1 };
    writeStore(KEY, all);
    throw fail('That code is not correct. Check your email and try again.', 'OTP_INVALID');
  }
  delete all[k];
  writeStore(KEY, all);
  window.dispatchEvent(new Event(DEMO_CODE_EVENT));
}

// Short-lived token after a correct reset code (lets the user set a new password)
export function issueToken(purpose, email) {
  const token = crypto.randomUUID();
  writeStore(KEY, { ...readStore(KEY, {}), [id(`token:${purpose}`, email)]: { code: token, expires: Date.now() + TTL_MS, attempts: 0 } });
  return token;
}

export function consumeToken(purpose, email, token) {
  const all = readStore(KEY, {});
  const k = id(`token:${purpose}`, email);
  const t = all[k];
  if (!t || t.code !== token || t.expires < Date.now()) throw fail('This reset session has expired. Please start again.', 'TOKEN_EXPIRED');
  delete all[k];
  writeStore(KEY, all);
}

// Lets the demo UI show the code because no email is sent. Real API -> always null.
export function demoCode(purpose, email) {
  if (!email) return null;
  return readStore(KEY, {})[id(purpose, email)]?.code ?? null;
}
