// ─────────────────────────────────────────────────────────────────────────────
// Admin sign-in — calls the API (backend.md Step 5, §6.4, §7.3).
// Sessions are httpOnly cookies set by the server (8 h); the browser never sees
// a token. Errors are ApiError: err.message (shown/translated), err.code
// ('current' | 'next' | 'password' for form fields, 'NO_PENDING', 'TOKEN_EXPIRED', 'LOCKED').
//
// ─────────────────────────────────────────────────────────────────────────────

import { api } from '@/shared/lib/api';
import { OTP_LENGTH, RESEND_SECONDS, fail } from '@/shared/lib/demoOtp';

export { OTP_LENGTH, RESEND_SECONDS };

// Who is signed in, for display only. Not a credential — the real session is the httpOnly cookie.
const DISPLAY_KEY = 'sb_admin_session';
function remember(admin) {
  try {
    if (admin) localStorage.setItem(DISPLAY_KEY, JSON.stringify(admin));
    else localStorage.removeItem(DISPLAY_KEY);
  } catch {}
  return admin;
}

// Step 1 → step 2 hand-over: the email (shown on the code page) + the server's login token
const PENDING_KEY = 'sb_admin_pending';
const PENDING_MS = 10 * 60 * 1000;
function pendingRead() {
  try {
    const p = JSON.parse(sessionStorage.getItem(PENDING_KEY));
    return p && p.expires > Date.now() ? p : null;
  } catch {
    return null;
  }
}
function pendingWrite(value) {
  try {
    if (value) sessionStorage.setItem(PENDING_KEY, JSON.stringify(value));
    else sessionStorage.removeItem(PENDING_KEY);
  } catch {}
}

// ── sign in ──────────────────────────────────────────────────────────────────
// The signed-in admin, or null. An expired access token is refreshed once.
export async function me() {
  try {
    return remember((await api('/admin/auth/me')).admin);
  } catch (err) {
    if (err.status === 401) {
      try {
        await api('/admin/auth/refresh', { method: 'POST' });
        return remember((await api('/admin/auth/me')).admin);
      } catch {
        return remember(null);
      }
    }
    throw err;
  }
}

// → { needsCode: true } (code emailed) or { admin } when the code step is off
export async function login({ email, password }) {
  const res = await api('/admin/auth/login', { method: 'POST', body: { email, password } });
  if (res.needsCode) {
    pendingWrite({ email: res.email, loginToken: res.loginToken, expires: Date.now() + PENDING_MS });
    return { needsCode: true };
  }
  return { admin: remember(res.admin) };
}

// Email waiting for its login code (null if none / expired)
export function pendingLoginEmail() {
  return pendingRead()?.email ?? null;
}

export function cancelPendingLogin() {
  pendingWrite(null);
}

export async function verifyLogin(code) {
  const pending = pendingRead();
  if (!pending) throw fail('Your sign-in has expired. Please sign in again.', 'NO_PENDING');
  const res = await api('/admin/auth/login/verify', { method: 'POST', body: { loginToken: pending.loginToken, code } });
  pendingWrite(null);
  return remember(res.admin);
}

export async function resendLoginCode() {
  const pending = pendingRead();
  if (pending) await api('/admin/auth/login/resend', { method: 'POST', body: { loginToken: pending.loginToken } });
}

export async function logout() {
  try {
    await api('/admin/auth/logout', { method: 'POST' });
  } finally {
    remember(null);
  }
}

// Ends every session of this admin (all devices), including this one
export async function logoutAll() {
  try {
    await api('/admin/auth/logout-all', { method: 'POST' });
  } finally {
    remember(null);
  }
}

// ── forgot password ──────────────────────────────────────────────────────────
export async function requestPasswordReset(email) {
  await api('/admin/auth/password/forgot', { method: 'POST', body: { email } });
}

export async function verifyResetCode({ email, code }) {
  return api('/admin/auth/password/verify', { method: 'POST', body: { email, code } }); // { resetToken }
}

export async function resetPassword({ email, resetToken, password }) {
  await api('/admin/auth/password/reset', { method: 'POST', body: { email, resetToken, password } });
  remember(null); // the server signed this admin out everywhere
}

// ── my account ───────────────────────────────────────────────────────────────
export async function updateProfile({ name }) {
  return remember((await api('/admin/auth/me', { method: 'PATCH', body: { name } })).admin);
}

// Other devices are signed out by the server; this one stays signed in
export async function changePassword({ current, next }) {
  await api('/admin/auth/password/change', { method: 'POST', body: { current, next } });
}

// ── invites (Step 9): the link from the invite email ─────────────────────────
// → { name, email, role } or null when the link is invalid / expired / used
export async function getInvite(token) {
  try {
    return await api(`/admin/auth/invites/${encodeURIComponent(token)}`);
  } catch (err) {
    if (err.status === 404 || err.status === 400) return null;
    throw err;
  }
}

export async function acceptInvite(token, { name, password }) {
  await api(`/admin/auth/invites/${encodeURIComponent(token)}/accept`, { method: 'POST', body: { name, password } });
}
