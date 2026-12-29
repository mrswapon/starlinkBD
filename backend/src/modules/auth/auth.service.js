// Customer accounts (backend.md §6.2, §6.3): register → email code → verified + signed in;
// login; forgot / verify / reset password. Sessions: 7 days, renewed on use.
// Messages match the website (they are translated to Bangla there).
import argon2 from 'argon2';
import mongoose from 'mongoose';
import { Customer } from '../customers/customer.model.js';
import { Session } from './session.model.js';
import { ApiError } from '../../utils/ApiError.js';
import { signToken, verifyToken, signAccessToken, randomToken, sha256 } from '../../utils/tokens.js';
import { createOtp, checkOtp, sentRecently, OTP_MINUTES } from './otp.service.js';
import { sendMail } from '../../services/mailer.js';
import { otpEmail } from '../../services/emails/otp.email.js';
import { CUSTOMER_SESSION_DAYS } from '../../config/cookies.js';
import { BD_PHONE, EMAIL } from '../../utils/schema.js';
import { logger } from '../../utils/logger.js';

export const RESEND_SECONDS = 60;
export const MIN_PASSWORD = 8;
const INVALID = 'Invalid email or password.';
const normEmail = (e) => String(e ?? '').trim().toLowerCase();
export const publicCustomer = (c) => ({ id: String(c._id), name: c.name, email: c.email, phone: c.phone });

// Same rules as the website forms (shared/utils/validation.js)
export function passwordError(password, min = MIN_PASSWORD) {
  if (String(password ?? '').length < min) return `Use at least ${min} characters.`;
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) return 'Use letters and at least one number.';
  return null;
}
const field = (message, name) => ApiError.badRequest(message, { field: name, code: name });

let dummyHash;
const dummy = async () => (dummyHash ??= await argon2.hash(randomToken(), { type: argon2.argon2id }));
const hash = (password) => argon2.hash(password, { type: argon2.argon2id });

async function sendCode(email, purpose, name) {
  const code = await createOtp(email, purpose);
  try {
    await sendMail({ to: email, ...otpEmail({ code, purpose, name, minutes: OTP_MINUTES }) });
  } catch (err) {
    logger.error({ err: err.message, purpose }, 'could not send the code email');
    throw new ApiError(503, 'We couldn’t send the email right now. Please try again in a minute.', { code: 'EMAIL_FAILED' });
  }
}

// ── register + verify ───────────────────────────────────────────────────────
export async function register({ name, email, phone, password }) {
  const key = normEmail(email);
  const cleanName = String(name ?? '').trim();
  const cleanPhone = String(phone ?? '').replace(/[\s-]/g, '');
  if (cleanName.length < 2) throw field('Enter your full name.', 'name');
  if (!EMAIL.test(key)) throw field('Enter a valid email address.', 'email');
  if (!BD_PHONE.test(cleanPhone)) throw field('Enter a valid Bangladeshi number, e.g. 01712 345678.', 'phone');
  const pErr = passwordError(password);
  if (pErr) throw field(pErr, 'password');

  const existing = await Customer.findOne({ email: key });
  if (existing?.emailVerified) throw ApiError.conflict('An account with this email already exists. Please sign in.', { code: 'EMAIL_TAKEN', field: 'email' });
  const data = { name: cleanName.slice(0, 80), phone: cleanPhone, passwordHash: await hash(password) };
  if (existing) await Customer.updateOne({ _id: existing._id }, data); // not verified yet → start over
  else await Customer.create({ ...data, email: key, emailVerified: false });

  await sendCode(key, 'verify_email', cleanName);
  return { email: key };
}

// Sends a new code if the account is waiting for verification (max once a minute). Always "ok".
export async function resendVerification(email) {
  const key = normEmail(email);
  const c = await Customer.findOne({ email: key, emailVerified: false });
  if (c && !(await sentRecently(key, 'verify_email', RESEND_SECONDS))) await sendCode(key, 'verify_email', c.name);
}

export async function verifyEmail({ email, code }) {
  const key = normEmail(email);
  await checkOtp(key, 'verify_email', code);
  const c = await Customer.findOne({ email: key });
  if (!c) throw ApiError.notFound('Account not found. Please register again.', { code: 'NOT_FOUND' });
  if (c.status === 'blocked') throw ApiError.forbidden('This account has been blocked. Please contact support.', { code: 'BLOCKED' });
  c.emailVerified = true;
  await c.save();
  return c;
}

// ── login ───────────────────────────────────────────────────────────────────
export async function login({ email, password }) {
  const key = normEmail(email);
  const c = await Customer.findOne({ email: key }).select('+passwordHash');
  const ok = c?.passwordHash ? await argon2.verify(c.passwordHash, String(password ?? '')) : (await argon2.verify(await dummy(), 'x'), false);
  if (!c || !ok) throw ApiError.unauthorized(INVALID, { code: 'INVALID_CREDENTIALS' });
  if (c.status === 'blocked') throw ApiError.forbidden('This account has been blocked. Please contact support.', { code: 'BLOCKED' });
  if (!c.emailVerified) {
    if (!(await sentRecently(key, 'verify_email', RESEND_SECONDS))) await sendCode(key, 'verify_email', c.name);
    throw ApiError.forbidden('Please verify your email first. We sent you a new code.', { code: 'EMAIL_NOT_VERIFIED' });
  }
  return c;
}

// ── sessions ────────────────────────────────────────────────────────────────
const sessionEnd = () => new Date(Date.now() + CUSTOMER_SESSION_DAYS * 86400000);
const accessFor = (c, session) => signAccessToken({ sub: String(c._id), type: 'customer', sid: String(session._id) });

export async function startSession(c, req) {
  const refreshToken = randomToken();
  const expiresAt = sessionEnd();
  const session = await Session.create({
    ownerType: 'customer', owner: c._id, ownerModel: 'Customer',
    refreshTokenHash: sha256(refreshToken), userAgent: String(req.get('user-agent') ?? '').slice(0, 300), ip: req.ip ?? '', expiresAt,
  });
  await Customer.updateOne({ _id: c._id }, { lastLoginAt: new Date() });
  return { accessToken: accessFor(c, session), refreshToken, expiresAt };
}

// New token pair; the 7 days start again. Re-using an OLD refresh token = stolen → all sessions end.
export async function refreshSession(refreshToken) {
  if (!refreshToken) throw ApiError.unauthorized(undefined, { code: 'UNAUTHENTICATED' });
  const h = sha256(refreshToken);
  const session = await Session.findOne({ ownerType: 'customer', refreshTokenHash: h, expiresAt: mongoose.trusted({ $gt: new Date() }) });
  if (!session) {
    const reused = await Session.findOne({ ownerType: 'customer', previousTokenHash: h });
    if (reused) {
      await Session.deleteMany({ ownerType: 'customer', owner: reused.owner });
      logger.warn({ customer: String(reused.owner) }, 'refresh token reuse — all customer sessions ended');
    }
    throw ApiError.unauthorized('Your session has expired. Please sign in again.', { code: 'UNAUTHENTICATED' });
  }
  const c = await Customer.findById(session.owner);
  if (!c || c.status === 'blocked') {
    await session.deleteOne();
    throw ApiError.unauthorized('Your session has expired. Please sign in again.', { code: 'UNAUTHENTICATED' });
  }
  const next = randomToken();
  session.previousTokenHash = h;
  session.refreshTokenHash = sha256(next);
  session.expiresAt = sessionEnd();
  await session.save();
  return { customer: c, accessToken: accessFor(c, session), refreshToken: next, expiresAt: session.expiresAt };
}

export async function endSessionByRefresh(refreshToken) {
  if (refreshToken) await Session.deleteOne({ ownerType: 'customer', refreshTokenHash: sha256(refreshToken) });
}

const endAllSessions = (customerId) => Session.deleteMany({ ownerType: 'customer', owner: customerId });

// ── forgot password (always answers the same way) ───────────────────────────
export async function requestPasswordReset(email) {
  const key = normEmail(email);
  const c = await Customer.findOne({ email: key, status: 'active' });
  if (c && !(await sentRecently(key, 'reset_password', RESEND_SECONDS))) await sendCode(key, 'reset_password', c.name);
}

export async function verifyResetCode({ email, code }) {
  const key = normEmail(email);
  await checkOtp(key, 'reset_password', code);
  const c = await Customer.findOne({ email: key, status: 'active' });
  if (!c) throw ApiError.badRequest('This reset session has expired. Please start again.', { code: 'TOKEN_EXPIRED' });
  return { resetToken: signToken('customer_reset', { sub: String(c._id), email: key }, '15m') };
}

export async function resetPassword({ email, resetToken, password }) {
  const expired = () => ApiError.badRequest('This reset session has expired. Please start again.', { code: 'TOKEN_EXPIRED' });
  let p;
  try {
    p = verifyToken('customer_reset', resetToken);
  } catch {
    throw expired();
  }
  if (p.email !== normEmail(email)) throw expired();
  const c = await Customer.findById(p.sub).select('+passwordChangedAt');
  if (!c || c.status === 'blocked' || (c.passwordChangedAt && c.passwordChangedAt.getTime() >= p.iat * 1000)) throw expired();
  const pErr = passwordError(password);
  if (pErr) throw field(pErr, 'password');
  await Customer.updateOne(
    { _id: c._id },
    // a reset proves the customer owns the inbox, so the email counts as verified
    { passwordHash: await hash(password), passwordChangedAt: new Date(Math.floor(Date.now() / 1000) * 1000), emailVerified: true }
  );
  await endAllSessions(c._id); // signed out everywhere
}
