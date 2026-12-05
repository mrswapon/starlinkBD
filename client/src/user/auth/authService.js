// ─────────────────────────────────────────────────────────────────────────────
// Customer accounts — calls the API (backend.md Step 7, §6.2, §6.3, §7.2).
// The session is an httpOnly cookie set by the server (7 days, renewed on use);
// the browser never sees a token or a password hash.
// Errors are ApiError: err.message (translated on the page), err.code
// ('EMAIL_NOT_VERIFIED', 'EMAIL_TAKEN', 'BLOCKED', 'TOKEN_EXPIRED', …), err.field.
// ─────────────────────────────────────────────────────────────────────────────

import { api } from '@/shared/lib/api';
import { OTP_LENGTH, RESEND_SECONDS } from '@/shared/lib/demoOtp';

export { OTP_LENGTH, RESEND_SECONDS };

const publicUser = (u) => (u ? { name: u.name, email: u.email, phone: u.phone } : null);


// ── session ──────────────────────────────────────────────────────────────────
// The signed-in customer, or null. An expired access token is refreshed once.
export async function me() {
  try {
    return publicUser((await api('/auth/me')).user);
  } catch (err) {
    if (err.status !== 401) throw err;
    try {
      await api('/auth/refresh', { method: 'POST' });
      return publicUser((await api('/auth/me')).user);
    } catch {
      return null;
    }
  }
}

export async function logout() {
  await api('/auth/logout', { method: 'POST' }).catch(() => {});
}

export async function login({ email, password }) {
  const { user } = await api('/auth/login', { method: 'POST', body: { email, password } });
  return publicUser(user);
}

// ── registration + email verification ───────────────────────────────────────
// → { email }; the code is emailed (the account is created but not signed in yet)
export async function register({ name, email, phone, password }) {
  return api('/auth/register', { method: 'POST', body: { name, email, phone, password } });
}

export async function resendVerification(email) {
  await api('/auth/verify/resend', { method: 'POST', body: { email } });
}

// Correct code → verified and signed in
export async function verifyEmail({ email, code }) {
  const { user } = await api('/auth/verify', { method: 'POST', body: { email, code } });
  return publicUser(user);
}

// ── forgot password ──────────────────────────────────────────────────────────
// Always "succeeds" so nobody can check which emails have accounts.
export async function requestPasswordReset(email) {
  await api('/auth/password/forgot', { method: 'POST', body: { email } });
}

export async function verifyResetCode({ email, code }) {
  return api('/auth/password/verify', { method: 'POST', body: { email, code } }); // { resetToken }
}

// Sets the new password; the server signs this customer out everywhere
export async function resetPassword({ email, resetToken, password }) {
  await api('/auth/password/reset', { method: 'POST', body: { email, resetToken, password } });
}
