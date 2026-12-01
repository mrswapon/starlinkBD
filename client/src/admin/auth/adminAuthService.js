// ─────────────────────────────────────────────────────────────────────────────
// TEMPORARY DEMO ADMIN AUTH — browser-only until the Express API exists (Phase 4).
// There is one demo admin (DEMO_ADMIN below). A changed password is kept only as a
// SHA-256 hash in localStorage. Nothing here is real security.
//
// Phase 4: replace each function body with an API call:
//   login              POST /admin/auth/login            -> { needsCode } | admin
//   verifyLogin        POST /admin/auth/login/verify     -> admin (sets httpOnly cookie)
//   resendLoginCode    POST /admin/auth/login/resend
//   me                 GET  /admin/auth/me               -> admin | null
//   logout             POST /admin/auth/logout
//   requestPasswordReset / verifyResetCode / resetPassword  -> /admin/auth/password/*
// The server: generic login errors, lockout after failed attempts, hashed OTPs,
// role check on EVERY admin route, audit log of sign-ins.
// ─────────────────────────────────────────────────────────────────────────────

import {
  OTP_LENGTH, RESEND_SECONDS, delay, normEmail, fail, readStore, writeStore,
  issueOtp, checkOtp, issueToken, consumeToken,
} from '@/shared/lib/demoOtp';
import { ADMIN_LOGIN_OTP, ADMIN_SESSION_HOURS, MAX_LOGIN_ATTEMPTS, LOCK_MINUTES, ADMIN_MIN_PASSWORD } from '@/admin/config/adminConfig';
import { findAdminByEmail, findInvite, activateAdmin, recordAdminLogin, renameAdmin } from '@/shared/services/opsService';
import { readDb } from '@/shared/services/demoDb';
import { passwordError } from '@/shared/utils/validation';

export { OTP_LENGTH, RESEND_SECONDS };

// Demo only — shown on the login page so the panel can be tried. Remove in Phase 4.
export const DEMO_ADMIN = { email: 'admin@starlinkbd.test', password: 'Starlink-Admin-2026' };

// Admin accounts live in the demo database (Admin → Admins). Only active ones can sign in.
const activeAdmin = (email) => {
  const a = findAdminByEmail(email);
  return a?.status === 'active' ? a : null;
};
const publicAdmin = (a) => ({ id: a.id, name: a.name, email: a.email, role: a.role });

const K = { session: 'sb_admin_session', pending: 'sb_admin_pending', pw: 'sb_admin_demo_pw', locks: 'sb_admin_locks' };
const PENDING_MS = 10 * 60 * 1000;

async function sha256(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function passwordMatches(email, password) {
  const stored = readStore(K.pw, {})[email];
  if (stored) return stored === (await sha256(password));
  return email === DEMO_ADMIN.email && password === DEMO_ADMIN.password; // other admins set a password via invite/reset
}

function session() {
  const s = readStore(K.session, null);
  if (s && s.expiresAt > Date.now()) return s;
  if (s) localStorage.removeItem(K.session);
  return null;
}

function startSession(admin) {
  writeStore(K.session, { ...publicAdmin(admin), expiresAt: Date.now() + ADMIN_SESSION_HOURS * 3600 * 1000 });
  recordAdminLogin(admin.id);
  return publicAdmin(admin);
}

function pendingRead() {
  try {
    const p = JSON.parse(sessionStorage.getItem(K.pending));
    return p && p.expires > Date.now() ? p : null;
  } catch {
    return null;
  }
}

function pendingWrite(value) {
  try {
    if (value) sessionStorage.setItem(K.pending, JSON.stringify(value));
    else sessionStorage.removeItem(K.pending);
  } catch {}
}

// ── lockout ──────────────────────────────────────────────────────────────────
function lockMessage(email) {
  const lock = readStore(K.locks, {})[email];
  if (lock?.until > Date.now()) {
    const min = Math.ceil((lock.until - Date.now()) / 60000);
    return `Too many failed attempts. Try again in ${min} minute${min > 1 ? 's' : ''}.`;
  }
  return null;
}

function recordFailure(email) {
  const locks = readStore(K.locks, {});
  const fails = (locks[email]?.until > Date.now() ? 0 : locks[email]?.fails ?? 0) + 1;
  locks[email] = fails >= MAX_LOGIN_ATTEMPTS ? { fails: 0, until: Date.now() + LOCK_MINUTES * 60000 } : { fails, until: 0 };
  writeStore(K.locks, locks);
}

function clearFailures(email) {
  const locks = readStore(K.locks, {});
  delete locks[email];
  writeStore(K.locks, locks);
}

// ── sign in ──────────────────────────────────────────────────────────────────
export async function me() {
  const s = session();
  if (!s) return null;
  // Re-check the account: deactivated or deleted admins lose access immediately
  const a = readDb().admins.find((x) => x.id === s.id && x.status === 'active');
  if (!a) {
    await logout();
    return null;
  }
  return publicAdmin(a);
}

export async function login({ email, password }) {
  await delay();
  const key = normEmail(email);
  const locked = lockMessage(key);
  if (locked) throw fail(locked, 'LOCKED');

  const admin = activeAdmin(key);
  if (!admin || !(await passwordMatches(key, password))) {
    recordFailure(key);
    throw fail(lockMessage(key) ?? 'Invalid email or password.', 'INVALID_CREDENTIALS');
  }
  clearFailures(key);

  if (ADMIN_LOGIN_OTP) {
    issueOtp('admin_login', key);
    pendingWrite({ email: key, expires: Date.now() + PENDING_MS });
    return { needsCode: true };
  }
  return { admin: startSession(admin) };
}

// Email waiting for its login code (null if none / expired)
export function pendingLoginEmail() {
  return pendingRead()?.email ?? null;
}

export function cancelPendingLogin() {
  pendingWrite(null);
}

export async function verifyLogin(code) {
  await delay();
  const pending = pendingRead();
  if (!pending) throw fail('Your sign-in has expired. Please sign in again.', 'NO_PENDING');
  checkOtp('admin_login', pending.email, code);
  pendingWrite(null);
  const admin = activeAdmin(pending.email);
  if (!admin) throw fail('This account can no longer sign in.', 'NO_PENDING');
  return startSession(admin);
}

export async function resendLoginCode() {
  await delay(300);
  const pending = pendingRead();
  if (pending) issueOtp('admin_login', pending.email);
}

export async function logout() {
  try {
    localStorage.removeItem(K.session);
  } catch {}
}

// ── forgot password ──────────────────────────────────────────────────────────
export async function requestPasswordReset(email) {
  await delay();
  const key = normEmail(email);
  if (activeAdmin(key)) issueOtp('admin_reset', key); // same response either way
}

export async function verifyResetCode({ email, code }) {
  await delay();
  const key = normEmail(email);
  checkOtp('admin_reset', key, code);
  return { resetToken: issueToken('admin_reset', key) };
}

export async function resetPassword({ email, resetToken, password }) {
  await delay();
  const key = normEmail(email);
  consumeToken('admin_reset', key, resetToken);
  writeStore(K.pw, { ...readStore(K.pw, {}), [key]: await sha256(password) });
  clearFailures(key);
  if (session()?.email === key) await logout(); // sign out after a password change
}

// ── invites ──────────────────────────────────────────────────────────────────
// Invite details for the accept page (null if invalid / expired)
export function getInvite(token) {
  const a = findInvite(token);
  return a ? { name: a.name, email: a.email, role: a.role } : null;
}

export async function acceptInvite(token, { name, password }) {
  await delay();
  const a = findInvite(token);
  if (!a) throw fail('This invite link is invalid or has expired. Ask a super admin to send a new one.', 'INVALID_INVITE');
  const err = passwordError(password, ADMIN_MIN_PASSWORD);
  if (err) throw fail(err, 'password');
  writeStore(K.pw, { ...readStore(K.pw, {}), [a.email]: await sha256(password) });
  activateAdmin(a.id, name);
}

// ── my account ───────────────────────────────────────────────────────────────
export async function updateProfile({ name }) {
  await delay();
  const s = session();
  if (!s) throw fail('Please sign in again.', 'NO_SESSION');
  const clean = (name ?? '').trim();
  if (clean.length < 2) throw fail('Enter your name.', 'name');
  renameAdmin(s.id, clean);
  writeStore(K.session, { ...s, name: clean });
  return { ...publicAdmin(s), name: clean };
}

export async function changePassword({ current, next }) {
  await delay();
  const s = session();
  if (!s) throw fail('Please sign in again.', 'NO_SESSION');
  if (!(await passwordMatches(s.email, current))) throw fail('Your current password is not correct.', 'current');
  const err = passwordError(next, ADMIN_MIN_PASSWORD);
  if (err) throw fail(err, 'next');
  if (current === next) throw fail('Choose a password you haven’t used here.', 'next');
  writeStore(K.pw, { ...readStore(K.pw, {}), [s.email]: await sha256(next) });
}
