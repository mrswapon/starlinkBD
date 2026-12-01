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

import {
  OTP_LENGTH, RESEND_SECONDS, DEMO_CODE_EVENT, delay, normEmail as norm, fail,
  readStore as read, writeStore as write, issueOtp, checkOtp, issueToken, consumeToken, demoCode,
} from '@/shared/lib/demoOtp';

export { OTP_LENGTH, RESEND_SECONDS, DEMO_CODE_EVENT, demoCode };
import { customerByEmail, upsertCustomer } from '@/shared/services/opsService';

const K = { session: 'sb_demo_session', accounts: 'sb_demo_accounts' };
const publicUser = ({ name, email, phone }) => ({ name, email, phone });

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
  if (customerByEmail(key)?.status === 'blocked') throw fail('This account has been blocked. Please contact support.', 'BLOCKED');
  const account = read(K.accounts, {})[key];
  if (account && !account.verified) {
    issueOtp('verify', key);
    throw fail('Please verify your email first. We sent you a new code.', 'EMAIL_NOT_VERIFIED');
  }
  const user = account ? publicUser(account) : { name: key.split('@')[0], email: key, phone: '' };
  upsertCustomer({ ...user, lastLoginAt: new Date().toISOString() });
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
  upsertCustomer({ email: key, name: name.trim(), phone: phone.trim(), emailVerified: false });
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
  upsertCustomer({ ...user, emailVerified: true, lastLoginAt: new Date().toISOString() });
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
  checkOtp('reset', norm(email), code);
  return { resetToken: issueToken('reset', norm(email)) };
}

export async function resetPassword({ email, resetToken }) {
  await delay();
  consumeToken('reset', norm(email), resetToken);
  // Real API: hash + save the new password, sign out other sessions.
}
