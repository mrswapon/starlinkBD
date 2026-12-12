// Website: /api/v1/auth/* — customer accounts (backend.md §7.2):
// register → emailed code → verified, sign in / out, refresh, /me, forgot password.
import { Router } from 'express';
import { validate } from '../../middlewares/validate.js';
import { requireCustomer } from '../../middlewares/auth.js';
import { loginLimiter, otpLimiter, verifyLimiter } from '../../middlewares/rateLimiter.js';
import * as v from './auth.validation.js';
import * as auth from './auth.controller.js';

export const authRoutes = Router();

// create an account
authRoutes.post('/register', otpLimiter, validate({ body: v.registerBody }), auth.register);
authRoutes.post('/verify', verifyLimiter, validate({ body: v.verifyBody }), auth.verifyEmail);
authRoutes.post('/verify/resend', otpLimiter, validate({ body: v.emailBody }), auth.resendVerification);

// sign in / out
authRoutes.post('/login', loginLimiter, validate({ body: v.loginBody }), auth.login);
authRoutes.post('/refresh', auth.refresh);
authRoutes.post('/logout', auth.logout);
authRoutes.get('/me', requireCustomer, auth.me);

// forgot password
authRoutes.post('/password/forgot', otpLimiter, validate({ body: v.emailBody }), auth.forgotPassword);
authRoutes.post('/password/verify', verifyLimiter, validate({ body: v.verifyBody }), auth.verifyResetCode);
authRoutes.post('/password/reset', verifyLimiter, validate({ body: v.resetPasswordBody }), auth.resetPassword);
