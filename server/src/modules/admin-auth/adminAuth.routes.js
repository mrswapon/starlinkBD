// /api/v1/admin/auth/* — admin sign-in and "My account" (backend.md §7.3).
import { Router } from 'express';
import { z } from 'zod';
import { validate } from '../../middlewares/validate.js';
import { requireAdmin } from '../../middlewares/auth.js';
import { loginLimiter, otpLimiter, verifyLimiter } from '../../middlewares/rateLimiter.js';
import { catchAsync } from '../../utils/catchAsync.js';
import { ok } from '../../utils/ApiResponse.js';
import { audit } from '../../utils/audit.js';
import { ADMIN_COOKIES, setAdminCookies, clearAdminCookies } from '../../config/cookies.js';
import * as auth from './adminAuth.service.js';
import { Admin } from '../admins/admin.model.js';
import { sha256 } from '../../utils/tokens.js';
import { ApiError } from '../../utils/ApiError.js';
import mongoose from 'mongoose';
import argon2 from 'argon2';

export const adminAuthRouter = Router();

const email = z.string().trim().max(120);
const password = z.string().min(1, 'Enter your password.').max(200);
const code = z.string().trim().regex(/^\d{6}$/, 'Enter all 6 digits.');
const token = z.string().min(10).max(2000);

async function signIn(req, res, admin) {
  setAdminCookies(res, await auth.startSession(admin, req));
  await audit(req, 'Signed in', { admin, entity: 'admin', entityId: admin._id });
  return ok(res, { admin: auth.publicAdmin(admin) });
}

// 1) email + password → { needsCode, loginToken } (code emailed) — or signed in when the code step is off
adminAuthRouter.post(
  '/login',
  loginLimiter,
  validate({ body: z.object({ email, password }).strict() }),
  catchAsync(async (req, res) => {
    const result = await auth.login(req.valid.body);
    if (result.admin) return signIn(req, res, result.admin);
    ok(res, { needsCode: true, loginToken: result.loginToken, email: result.email });
  })
);

// 2) the 6-digit code → session cookies
adminAuthRouter.post(
  '/login/verify',
  verifyLimiter,
  validate({ body: z.object({ loginToken: token, code }).strict() }),
  catchAsync(async (req, res) => signIn(req, res, await auth.verifyLogin(req.valid.body)))
);

adminAuthRouter.post(
  '/login/resend',
  otpLimiter,
  validate({ body: z.object({ loginToken: token }).strict() }),
  catchAsync(async (req, res) => {
    await auth.resendLoginCode(req.valid.body.loginToken);
    ok(res, { sent: true });
  })
);

// New access cookie (+ rotated refresh cookie). Called by the browser automatically.
adminAuthRouter.post(
  '/refresh',
  catchAsync(async (req, res) => {
    try {
      const { admin, ...tokens } = await auth.refreshSession(req.cookies?.[ADMIN_COOKIES.refresh.name]);
      setAdminCookies(res, tokens);
      ok(res, { admin: auth.publicAdmin(admin) });
    } catch (err) {
      clearAdminCookies(res);
      throw err;
    }
  })
);

adminAuthRouter.post(
  '/logout',
  catchAsync(async (req, res) => {
    await auth.endSessionByRefresh(req.cookies?.[ADMIN_COOKIES.refresh.name]);
    clearAdminCookies(res);
    ok(res, null, 204);
  })
);

// ── forgot password (no sign-in) ──
adminAuthRouter.post(
  '/password/forgot',
  otpLimiter,
  validate({ body: z.object({ email }).strict() }),
  catchAsync(async (req, res) => {
    await auth.requestPasswordReset(req.valid.body.email);
    ok(res, { sent: true }); // same answer whether or not the email is an admin
  })
);

adminAuthRouter.post(
  '/password/verify',
  verifyLimiter,
  validate({ body: z.object({ email, code }).strict() }),
  catchAsync(async (req, res) => ok(res, await auth.verifyResetCode(req.valid.body)))
);

adminAuthRouter.post(
  '/password/reset',
  validate({ body: z.object({ email, resetToken: token, password: z.string().max(200) }).strict() }),
  catchAsync(async (req, res) => {
    const admin = await auth.resetPassword(req.valid.body);
    await audit(req, 'Reset password', { admin, entity: 'admin', entityId: admin._id });
    clearAdminCookies(res);
    ok(res, { reset: true });
  })
);

// ── signed in ──
adminAuthRouter.get('/me', requireAdmin, (req, res) => ok(res, { admin: auth.publicAdmin(req.admin) }));

adminAuthRouter.patch(
  '/me',
  requireAdmin,
  validate({ body: z.object({ name: z.string().max(200) }).strict() }),
  catchAsync(async (req, res) => ok(res, { admin: await auth.updateName(req.admin, req.valid.body.name) }))
);

adminAuthRouter.post(
  '/password/change',
  requireAdmin,
  validate({ body: z.object({ current: z.string().max(200), next: z.string().max(200) }).strict() }),
  catchAsync(async (req, res) => {
    const signedOut = await auth.changePassword(req.admin, req.sessionId, req.valid.body);
    await audit(req, 'Changed password', { entity: 'admin', entityId: req.admin._id });
    ok(res, { signedOutOthers: signedOut });
  })
);

adminAuthRouter.post(
  '/logout-all',
  requireAdmin,
  catchAsync(async (req, res) => {
    await auth.endAllSessions(req.admin._id);
    await audit(req, 'Signed out of all devices', { entity: 'admin', entityId: req.admin._id });
    clearAdminCookies(res);
    ok(res, null, 204);
  })
);

// ── invites (Step 9): the emailed link → set name + password ──
async function findInvite(token) {
  if (typeof token !== 'string' || token.length < 20 || token.length > 200) return null;
  return Admin.findOne({ status: 'invited', inviteTokenHash: sha256(token), inviteExpiresAt: mongoose.trusted({ $gt: new Date() }) }).select('+inviteTokenHash +inviteExpiresAt');
}
const INVALID_INVITE = 'This invite link is invalid or has expired. Ask a super admin to send a new one.';

adminAuthRouter.get(
  '/invites/:token',
  verifyLimiter,
  catchAsync(async (req, res) => {
    const a = await findInvite(req.params.token);
    if (!a) throw ApiError.notFound(INVALID_INVITE, { code: 'INVALID_INVITE' });
    ok(res, { name: a.name, email: a.email, role: a.role });
  })
);

adminAuthRouter.post(
  '/invites/:token/accept',
  verifyLimiter,
  validate({ body: z.object({ name: z.string().max(200), password: z.string().max(200) }).strict() }),
  catchAsync(async (req, res) => {
    const a = await findInvite(req.params.token);
    if (!a) throw ApiError.notFound(INVALID_INVITE, { code: 'INVALID_INVITE' });
    const err = auth.passwordError(req.valid.body.password);
    if (err) throw ApiError.badRequest(err, { field: 'password', code: 'password' });
    a.name = req.valid.body.name.trim().slice(0, 80) || a.name;
    a.passwordHash = await argon2.hash(req.valid.body.password, { type: argon2.argon2id });
    a.status = 'active';
    a.inviteTokenHash = undefined;
    a.inviteExpiresAt = undefined;
    await a.save();
    await audit(req, 'Accepted invite', { admin: a, entity: 'admin', entityId: a._id, summary: a.email });
    ok(res, { accepted: true });
  })
);
