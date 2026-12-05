// /api/v1/auth/* — website customer accounts (backend.md §7.2).
import { Router } from 'express';
import { z } from 'zod';
import { validate } from '../../middlewares/validate.js';
import { requireCustomer } from '../../middlewares/auth.js';
import { loginLimiter, otpLimiter, verifyLimiter } from '../../middlewares/rateLimiter.js';
import { catchAsync } from '../../utils/catchAsync.js';
import { ok, created } from '../../utils/ApiResponse.js';
import { CUSTOMER_COOKIES, setCustomerCookies, clearCustomerCookies } from '../../config/cookies.js';
import * as auth from './customerAuth.service.js';

export const customerAuthRouter = Router();

const email = z.string().trim().max(120);
const code = z.string().trim().regex(/^\d{6}$/, 'Enter all 6 digits.');
const token = z.string().min(10).max(2000);
const str = (max) => z.string().max(max);

async function signIn(req, res, customer, status = 200) {
  setCustomerCookies(res, await auth.startSession(customer, req));
  return ok(res, { user: auth.publicCustomer(customer) }, status);
}

// name, email, phone, password → code emailed → { email }
customerAuthRouter.post(
  '/register',
  otpLimiter,
  validate({ body: z.object({ name: str(200), email, phone: str(40), password: str(200) }).strict() }),
  catchAsync(async (req, res) => created(res, await auth.register(req.valid.body)))
);

// code → verified + signed in
customerAuthRouter.post(
  '/verify',
  verifyLimiter,
  validate({ body: z.object({ email, code }).strict() }),
  catchAsync(async (req, res) => signIn(req, res, await auth.verifyEmail(req.valid.body)))
);

customerAuthRouter.post(
  '/verify/resend',
  otpLimiter,
  validate({ body: z.object({ email }).strict() }),
  catchAsync(async (req, res) => {
    await auth.resendVerification(req.valid.body.email);
    ok(res, { sent: true });
  })
);

customerAuthRouter.post(
  '/login',
  loginLimiter,
  validate({ body: z.object({ email, password: str(200) }).strict() }),
  catchAsync(async (req, res) => signIn(req, res, await auth.login(req.valid.body)))
);

customerAuthRouter.post(
  '/refresh',
  catchAsync(async (req, res) => {
    try {
      const { customer, ...tokens } = await auth.refreshSession(req.cookies?.[CUSTOMER_COOKIES.refresh.name]);
      setCustomerCookies(res, tokens);
      ok(res, { user: auth.publicCustomer(customer) });
    } catch (err) {
      clearCustomerCookies(res);
      throw err;
    }
  })
);

customerAuthRouter.post(
  '/logout',
  catchAsync(async (req, res) => {
    await auth.endSessionByRefresh(req.cookies?.[CUSTOMER_COOKIES.refresh.name]);
    clearCustomerCookies(res);
    ok(res, null, 204);
  })
);

customerAuthRouter.get('/me', requireCustomer, (req, res) => ok(res, { user: auth.publicCustomer(req.customer) }));

// ── forgot password ──
customerAuthRouter.post(
  '/password/forgot',
  otpLimiter,
  validate({ body: z.object({ email }).strict() }),
  catchAsync(async (req, res) => {
    await auth.requestPasswordReset(req.valid.body.email);
    ok(res, { sent: true }); // same answer for every email
  })
);

customerAuthRouter.post(
  '/password/verify',
  verifyLimiter,
  validate({ body: z.object({ email, code }).strict() }),
  catchAsync(async (req, res) => ok(res, await auth.verifyResetCode(req.valid.body)))
);

customerAuthRouter.post(
  '/password/reset',
  verifyLimiter,
  validate({ body: z.object({ email, resetToken: token, password: str(200) }).strict() }),
  catchAsync(async (req, res) => {
    await auth.resetPassword(req.valid.body);
    clearCustomerCookies(res);
    ok(res, { reset: true });
  })
);
