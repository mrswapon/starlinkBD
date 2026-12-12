// Admin sign-in + My account request handlers. Sessions live in httpOnly cookies.
import * as auth from './adminAuth.service.js';
import { audit } from '../audit/audit.service.js';
import { catchAsync } from '../../utils/catchAsync.js';
import { ok } from '../../utils/ApiResponse.js';
import { ADMIN_COOKIES, setAdminCookies, clearAdminCookies } from '../../config/cookies.js';

async function signIn(req, res, admin) {
  setAdminCookies(res, await auth.startSession(admin, req));
  await audit(req, 'Signed in', { admin, entity: 'admin', entityId: admin._id });
  return ok(res, { admin: auth.publicAdmin(admin) });
}

// 1) email + password → { needsCode, loginToken } (code emailed) — or signed in when the code step is off
export const login = catchAsync(async (req, res) => {
  const result = await auth.login(req.valid.body);
  if (result.admin) return signIn(req, res, result.admin);
  ok(res, { needsCode: true, loginToken: result.loginToken, email: result.email });
});

// 2) the 6-digit code → session cookies
export const verifyLogin = catchAsync(async (req, res) => signIn(req, res, await auth.verifyLogin(req.valid.body)));

export const resendLoginCode = catchAsync(async (req, res) => {
  await auth.resendLoginCode(req.valid.body.loginToken);
  ok(res, { sent: true });
});

// New access cookie (+ rotated refresh cookie). Called by the browser automatically.
export const refresh = catchAsync(async (req, res) => {
  try {
    const { admin, ...tokens } = await auth.refreshSession(req.cookies?.[ADMIN_COOKIES.refresh.name]);
    setAdminCookies(res, tokens);
    ok(res, { admin: auth.publicAdmin(admin) });
  } catch (err) {
    clearAdminCookies(res);
    throw err;
  }
});

export const logout = catchAsync(async (req, res) => {
  await auth.endSessionByRefresh(req.cookies?.[ADMIN_COOKIES.refresh.name]);
  clearAdminCookies(res);
  ok(res, null, 204);
});

// ── forgot password (no sign-in) ──
export const forgotPassword = catchAsync(async (req, res) => {
  await auth.requestPasswordReset(req.valid.body.email);
  ok(res, { sent: true }); // same answer whether or not the email is an admin
});

export const verifyResetCode = catchAsync(async (req, res) => ok(res, await auth.verifyResetCode(req.valid.body)));

export const resetPassword = catchAsync(async (req, res) => {
  const admin = await auth.resetPassword(req.valid.body);
  await audit(req, 'Reset password', { admin, entity: 'admin', entityId: admin._id });
  clearAdminCookies(res);
  ok(res, { reset: true });
});

// ── signed in: My account ──
export const me = (req, res) => ok(res, { admin: auth.publicAdmin(req.admin) });

export const updateMe = catchAsync(async (req, res) => ok(res, { admin: await auth.updateName(req.admin, req.valid.body.name) }));

export const changePassword = catchAsync(async (req, res) => {
  const signedOut = await auth.changePassword(req.admin, req.sessionId, req.valid.body);
  await audit(req, 'Changed password', { entity: 'admin', entityId: req.admin._id });
  ok(res, { signedOutOthers: signedOut });
});

export const logoutAll = catchAsync(async (req, res) => {
  await auth.endAllSessions(req.admin._id);
  await audit(req, 'Signed out of all devices', { entity: 'admin', entityId: req.admin._id });
  clearAdminCookies(res);
  ok(res, null, 204);
});
