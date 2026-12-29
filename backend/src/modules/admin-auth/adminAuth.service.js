// Admin sign-in (backend.md §6.1, §6.4): password → email code → session cookies (8 h).
// Lockout: 5 wrong passwords = 15 minutes. Same error for a wrong email, a wrong
// password or a disabled account. Messages match the frontend (Bangla translations).
import argon2 from 'argon2';
import mongoose from 'mongoose';
import { Admin } from '../admins/admin.model.js';
import { Session } from '../auth/session.model.js';
import { ApiError } from '../../utils/ApiError.js';
import { signToken, verifyToken, signAccessToken, randomToken, sha256 } from '../../utils/tokens.js';
import { createOtp, checkOtp, OTP_MINUTES } from '../auth/otp.service.js';
import { sendMail } from '../../services/mailer.js';
import { otpEmail } from '../../services/emails/otp.email.js';
import { config } from '../../config/env.js';
import { ADMIN_SESSION_HOURS } from '../../config/cookies.js';
import { logger } from '../../utils/logger.js';

export const MAX_LOGIN_ATTEMPTS = 5;
export const LOCK_MINUTES = 15;
export const ADMIN_MIN_PASSWORD = 10;

const INVALID = 'Invalid email or password.';
const normEmail = (e) => String(e ?? '').trim().toLowerCase();
export const publicAdmin = (a) => ({ id: String(a._id), name: a.name, email: a.email, role: a.role });

// Same rule as the frontend passwordError()
export function passwordError(password, min = ADMIN_MIN_PASSWORD) {
  if (String(password).length < min) return `Use at least ${min} characters.`;
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) return 'Use letters and at least one number.';
  return null;
}

const lockMessage = (until) => {
  const min = Math.max(1, Math.ceil((until.getTime() - Date.now()) / 60000));
  return `Too many failed attempts. Try again in ${min} minute${min > 1 ? 's' : ''}.`;
};

// A real-looking hash so a wrong email takes as long as a wrong password (no timing hint)
let dummyHash;
const dummy = async () => (dummyHash ??= await argon2.hash(randomToken(), { type: argon2.argon2id }));

async function sendCode(email, purpose, name) {
  const code = await createOtp(email, purpose);
  // the code must arrive, but a mail hiccup is reported as a clear error (not a crash)
  try {
    await sendMail({ to: email, ...otpEmail({ code, purpose, name, minutes: OTP_MINUTES }) });
  } catch (err) {
    logger.error({ err: err.message, purpose }, 'could not send the code email');
    throw new ApiError(503, 'We couldn’t send the email right now. Please try again in a minute.', { code: 'EMAIL_FAILED' });
  }
}

// ── step 1: email + password ────────────────────────────────────────────────
export async function login({ email, password }) {
  const key = normEmail(email);
  const admin = await Admin.findOne({ email: key }).select('+passwordHash +failedLogins +lockedUntil');
  if (admin?.lockedUntil && admin.lockedUntil > new Date()) throw ApiError.unauthorized(lockMessage(admin.lockedUntil), { code: 'LOCKED' });

  const ok = admin?.passwordHash ? await argon2.verify(admin.passwordHash, String(password ?? '')) : (await argon2.verify(await dummy(), 'x'), false);
  if (!admin || !ok || admin.status !== 'active') {
    if (admin) {
      const fails = (admin.failedLogins ?? 0) + 1;
      const lock = fails >= MAX_LOGIN_ATTEMPTS;
      await Admin.updateOne({ _id: admin._id }, lock ? { failedLogins: 0, lockedUntil: new Date(Date.now() + LOCK_MINUTES * 60000) } : { failedLogins: fails });
      if (lock) throw ApiError.unauthorized(lockMessage(new Date(Date.now() + LOCK_MINUTES * 60000)), { code: 'LOCKED' });
    }
    throw ApiError.unauthorized(INVALID, { code: 'INVALID_CREDENTIALS' });
  }
  if (admin.failedLogins || admin.lockedUntil) await Admin.updateOne({ _id: admin._id }, { failedLogins: 0, lockedUntil: null });

  if (!config.auth.adminLoginOtp) return { admin };
  await sendCode(key, 'admin_login', admin.name);
  // ties step 2 to step 1: the code alone is useless (5 min, used up with the code)
  const loginToken = signToken('admin_login', { sub: String(admin._id), email: key }, '10m');
  return { needsCode: true, loginToken, email: key };
}

function readLoginToken(loginToken) {
  return verifyToken('admin_login', loginToken, { expiredMessage: 'Your sign-in has expired. Please sign in again.' });
}

export async function resendLoginCode(loginToken) {
  const p = readLoginToken(loginToken);
  const admin = await Admin.findById(p.sub);
  if (admin?.status === 'active') await sendCode(p.email, 'admin_login', admin.name);
}

// ── step 2: the email code ──────────────────────────────────────────────────
export async function verifyLogin({ loginToken, code }) {
  let p;
  try {
    p = readLoginToken(loginToken);
  } catch {
    throw ApiError.unauthorized('Your sign-in has expired. Please sign in again.', { code: 'NO_PENDING' });
  }
  await checkOtp(p.email, 'admin_login', code);
  const admin = await Admin.findById(p.sub);
  if (!admin || admin.status !== 'active') throw ApiError.unauthorized('This account can no longer sign in.', { code: 'NO_PENDING' });
  return admin;
}

// ── sessions ────────────────────────────────────────────────────────────────
export async function startSession(admin, req) {
  const refreshToken = randomToken();
  const expiresAt = new Date(Date.now() + ADMIN_SESSION_HOURS * 3600 * 1000);
  const session = await Session.create({
    ownerType: 'admin', owner: admin._id, ownerModel: 'Admin',
    refreshTokenHash: sha256(refreshToken), userAgent: String(req.get('user-agent') ?? '').slice(0, 300), ip: req.ip ?? '', expiresAt,
  });
  await Admin.updateOne({ _id: admin._id }, { lastLoginAt: new Date() });
  return { accessToken: accessFor(admin, session), refreshToken, expiresAt };
}

const accessFor = (admin, session) => signAccessToken({ sub: String(admin._id), type: 'admin', role: admin.role, sid: String(session._id) });

// New token pair for the same session (same 8-hour end time). Re-using an OLD
// refresh token means it was stolen → every session of that admin ends.
export async function refreshSession(refreshToken) {
  if (!refreshToken) throw ApiError.unauthorized(undefined, { code: 'UNAUTHENTICATED' });
  const hash = sha256(refreshToken);
  const session = await Session.findOne({ ownerType: 'admin', refreshTokenHash: hash, expiresAt: mongoose.trusted({ $gt: new Date() }) });
  if (!session) {
    const reused = await Session.findOne({ ownerType: 'admin', previousTokenHash: hash });
    if (reused) {
      await Session.deleteMany({ ownerType: 'admin', owner: reused.owner });
      logger.warn({ admin: String(reused.owner) }, 'refresh token reuse — all admin sessions ended');
    }
    throw ApiError.unauthorized('Your session has expired. Please sign in again.', { code: 'UNAUTHENTICATED' });
  }
  const admin = await Admin.findById(session.owner);
  if (!admin || admin.status !== 'active') {
    await session.deleteOne();
    throw ApiError.unauthorized('This account can no longer sign in.', { code: 'UNAUTHENTICATED' });
  }
  const next = randomToken();
  session.previousTokenHash = hash;
  session.refreshTokenHash = sha256(next);
  await session.save();
  return { admin, accessToken: accessFor(admin, session), refreshToken: next, expiresAt: session.expiresAt };
}

export async function endSessionByRefresh(refreshToken) {
  if (refreshToken) await Session.deleteOne({ ownerType: 'admin', refreshTokenHash: sha256(refreshToken) });
}

export async function endAllSessions(adminId, { exceptSessionId } = {}) {
  const filter = { ownerType: 'admin', owner: adminId };
  // our own operators must be marked trusted (sanitizeFilter is on)
  if (exceptSessionId) filter._id = mongoose.trusted({ $ne: exceptSessionId });
  return (await Session.deleteMany(filter)).deletedCount;
}

// ── forgot password ─────────────────────────────────────────────────────────
// Always answers the same way (doesn't reveal which emails are admins)
export async function requestPasswordReset(email) {
  const key = normEmail(email);
  const admin = await Admin.findOne({ email: key, status: 'active' });
  if (admin) await sendCode(key, 'admin_reset', admin.name);
}

export async function verifyResetCode({ email, code }) {
  const key = normEmail(email);
  await checkOtp(key, 'admin_reset', code);
  const admin = await Admin.findOne({ email: key, status: 'active' });
  if (!admin) throw ApiError.badRequest('This reset session has expired. Please start again.', { code: 'TOKEN_EXPIRED' });
  return { resetToken: signToken('admin_reset', { sub: String(admin._id), email: key }, '15m') };
}

export async function resetPassword({ email, resetToken, password }) {
  const expired = () => ApiError.badRequest('This reset session has expired. Please start again.', { code: 'TOKEN_EXPIRED' });
  let p;
  try {
    p = verifyToken('admin_reset', resetToken);
  } catch {
    throw expired();
  }
  if (p.email !== normEmail(email)) throw expired();
  const admin = await Admin.findById(p.sub).select('+passwordChangedAt');
  // one use only: a reset done after this token was issued voids it
  if (!admin || admin.status !== 'active' || (admin.passwordChangedAt && admin.passwordChangedAt.getTime() >= p.iat * 1000)) throw expired();
  const err = passwordError(password);
  if (err) throw ApiError.badRequest(err, { code: 'password', field: 'password' });
  await setPassword(admin._id, password);
  await endAllSessions(admin._id); // sign out everywhere after a reset
  return admin;
}

async function setPassword(adminId, password) {
  // rounded down to the second (JWT iat is in seconds): reset tokens issued before this are void
  const changedAt = new Date(Math.floor(Date.now() / 1000) * 1000);
  await Admin.updateOne(
    { _id: adminId },
    { passwordHash: await argon2.hash(password, { type: argon2.argon2id }), passwordChangedAt: changedAt, failedLogins: 0, lockedUntil: null }
  );
}

// ── my account ──────────────────────────────────────────────────────────────
export async function updateName(admin, name) {
  const clean = String(name ?? '').trim();
  if (clean.length < 2) throw ApiError.badRequest('Enter your name.', { code: 'name', field: 'name' });
  await Admin.updateOne({ _id: admin._id }, { name: clean.slice(0, 80) });
  return { ...publicAdmin(admin), name: clean.slice(0, 80) };
}

export async function changePassword(admin, sessionId, { current, next }) {
  const full = await Admin.findById(admin._id).select('+passwordHash');
  if (!full?.passwordHash || !(await argon2.verify(full.passwordHash, String(current ?? '')))) {
    throw ApiError.badRequest('Your current password is not correct.', { code: 'current', field: 'current' });
  }
  const err = passwordError(next);
  if (err) throw ApiError.badRequest(err, { code: 'next', field: 'next' });
  if (current === next) throw ApiError.badRequest('Choose a password you haven’t used here.', { code: 'next', field: 'next' });
  await setPassword(admin._id, next);
  return endAllSessions(admin._id, { exceptSessionId: sessionId }); // other devices are signed out
}
