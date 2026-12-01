// ─────────────────────────────────────────────────────────────────────────────
// TEMPORARY DEMO AUTH — runs only in the browser until the Express API exists.
// Stores ONLY name/email/phone + demo OTPs in localStorage (never passwords) and
// accepts any valid-looking password. Do NOT ship this to production.
//
// When the backend is ready, replace each function body with an API call:
//   register            POST /auth/register          -> { email }   (sends OTP email)
//   resendVerification  POST /auth/verify/resend
//   verifyEmail         POST /auth/verify            -> user        (sets httpOnly cookie)
//   login               POST /auth/login             -> user | 403 EMAIL_NOT_VERIFIED
//   me                  GET  /auth/me                -> user | null
//   logout              POST /auth/logout
//   requestPasswordReset POST /auth/password/forgot  (always 200, sends OTP if account exists)
//   verifyResetCode     POST /auth/password/verify   -> { resetToken } (short-lived)
//   resetPassword       POST /auth/password/reset
// Server side: hash OTPs, expire in 10 min, limit attempts, rate-limit resend.
// ─────────────────────────────────────────────────────────────────────────────

export const OTP_LENGTH = 6;
export const RESEND_SECONDS = 60;
const OTP_TTL_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 5;

const K = { session: 'sb_demo_session', accounts: 'sb_demo_accounts', otp: 'sb_demo_otp' };
const delay = (ms = 450) => new Promise((r) => setTimeout(r, ms));
const norm = (email) => email.trim().toLowerCase();
const publicUser = ({ name, email, phone }) => ({ name, email, phone });

function fail(message, code) {
  const e = new Error(message);
  e.code = code;
  return e;
}
function read(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}
function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage blocked */
  }
}

// ── demo OTP helpers ─────────────────────────────────────────────────────────
export const DEMO_CODE_EVENT = 'sb-demo-code';

function issueOtp(purpose, email) {
  const code = String(Math.floor(100000 + Math.random() * 900000));
  write(K.otp, { ...read(K.otp, {}), [`${purpose}:${email}`]: { code, expires: Date.now() + OTP_TTL_MS, attempts: 0 } });
  window.dispatchEvent(new Event(DEMO_CODE_EVENT));
}

function checkOtp(purpose, email, code) {
  const otps = read(K.otp, {});
  const key = `${purpose}:${email}`;
  const otp = otps[key];
  if (!otp || otp.expires < Date.now()) throw fail('This code has expired. Please request a new one.', 'OTP_EXPIRED');
  if (otp.attempts >= MAX_ATTEMPTS) throw fail('Too many wrong attempts. Please request a new code.', 'OTP_LOCKED');
  if (otp.code !== code) {
    otps[key] = { ...otp, attempts: otp.attempts + 1 };
    write(K.otp, otps);
    throw fail('That code is not correct. Check your email and try again.', 'OTP_INVALID');
  }
  delete otps[key];
  write(K.otp, otps);
  window.dispatchEvent(new Event(DEMO_CODE_EVENT));
}

// Demo only: lets the UI show the code because no email is sent. Real API -> always null.
export function demoCode(purpose, email) {
  if (!email) return null;
  return read(K.otp, {})[`${purpose}:${norm(email)}`]?.code ?? null;
}

// ── session ──────────────────────────────────────────────────────────────────
export async function me() {
  return read(K.session, null);
}

export async function logout() {
  try {
    localStorage.removeItem(K.session);
  } catch {}
}

export async function login({ email }) {
  await delay();
  const key = norm(email);
  const account = read(K.accounts, {})[key];
  if (account && !account.verified) {
    issueOtp('verify', key);
    throw fail('Please verify your email first. We sent you a new code.', 'EMAIL_NOT_VERIFIED');
  }
  const user = account ? publicUser(account) : { name: key.split('@')[0], email: key, phone: '' };
  write(K.session, user);
  return user;
}

// ── registration + email verification ───────────────────────────────────────
export async function register({ name, email, phone }) {
  await delay();
  const key = norm(email);
  const accounts = read(K.accounts, {});
  if (accounts[key]?.verified) throw fail('An account with this email already exists. Please sign in.', 'EMAIL_TAKEN');
  write(K.accounts, { ...accounts, [key]: { name: name.trim(), email: key, phone: phone.trim(), verified: false } });
  issueOtp('verify', key);
  return { email: key };
}

export async function resendVerification(email) {
  await delay(300);
  const key = norm(email);
  const account = read(K.accounts, {})[key];
  if (account && !account.verified) issueOtp('verify', key);
}

export async function verifyEmail({ email, code }) {
  await delay();
  const key = norm(email);
  checkOtp('verify', key, code);
  const accounts = read(K.accounts, {});
  if (!accounts[key]) throw fail('Account not found. Please register again.', 'NOT_FOUND');
  accounts[key].verified = true;
  write(K.accounts, accounts);
  const user = publicUser(accounts[key]);
  write(K.session, user);
  return user;
}

// ── forgot password ──────────────────────────────────────────────────────────
// Always "succeeds" so nobody can check which emails have accounts.
export async function requestPasswordReset(email) {
  await delay();
  const key = norm(email);
  if (read(K.accounts, {})[key]) issueOtp('reset', key);
}

export async function verifyResetCode({ email, code }) {
  await delay();
  const key = norm(email);
  checkOtp('reset', key, code);
  const resetToken = crypto.randomUUID();
  write(K.otp, { ...read(K.otp, {}), [`token:${key}`]: { code: resetToken, expires: Date.now() + OTP_TTL_MS, attempts: 0 } });
  return { resetToken };
}

export async function resetPassword({ email, resetToken }) {
  await delay();
  const key = norm(email);
  const otps = read(K.otp, {});
  const token = otps[`token:${key}`];
  if (!token || token.code !== resetToken || token.expires < Date.now()) {
    throw fail('This reset link has expired. Please start again.', 'TOKEN_EXPIRED');
  }
  delete otps[`token:${key}`];
  write(K.otp, otps);
  // Real API: hash + save the new password, sign out other sessions.
}
