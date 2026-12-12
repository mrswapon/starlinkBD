// Admin: /api/v1/admin/auth/* — sign-in (password → emailed code), forgot password,
// My account, and invite links. Everything else under /admin needs a signed-in admin.
import { Router } from 'express';
import { validate } from '../../middlewares/validate.js';
import { requireAdmin } from '../../middlewares/auth.js';
import { loginLimiter, otpLimiter, verifyLimiter } from '../../middlewares/rateLimiter.js';
import * as v from './adminAuth.validation.js';
import * as auth from './adminAuth.controller.js';
import * as admin from '../admins/admin.controller.js';
import { acceptInviteBody } from '../admins/admin.validation.js';

export const adminAuthRoutes = Router();

// sign in / out
adminAuthRoutes.post('/login', loginLimiter, validate({ body: v.loginBody }), auth.login);
adminAuthRoutes.post('/login/verify', verifyLimiter, validate({ body: v.verifyLoginBody }), auth.verifyLogin);
adminAuthRoutes.post('/login/resend', otpLimiter, validate({ body: v.resendLoginBody }), auth.resendLoginCode);
adminAuthRoutes.post('/refresh', auth.refresh);
adminAuthRoutes.post('/logout', auth.logout);

// forgot password (no sign-in)
adminAuthRoutes.post('/password/forgot', otpLimiter, validate({ body: v.forgotPasswordBody }), auth.forgotPassword);
adminAuthRoutes.post('/password/verify', verifyLimiter, validate({ body: v.verifyResetBody }), auth.verifyResetCode);
adminAuthRoutes.post('/password/reset', validate({ body: v.resetPasswordBody }), auth.resetPassword);

// signed in: My account
adminAuthRoutes.get('/me', requireAdmin, auth.me);
adminAuthRoutes.patch('/me', requireAdmin, validate({ body: v.updateMeBody }), auth.updateMe);
adminAuthRoutes.post('/password/change', requireAdmin, validate({ body: v.changePasswordBody }), auth.changePassword);
adminAuthRoutes.post('/logout-all', requireAdmin, auth.logoutAll);

// invite link from the email → set name + password
adminAuthRoutes.get('/invites/:token', verifyLimiter, admin.getInvite);
adminAuthRoutes.post('/invites/:token/accept', verifyLimiter, validate({ body: acceptInviteBody }), admin.acceptInvite);
