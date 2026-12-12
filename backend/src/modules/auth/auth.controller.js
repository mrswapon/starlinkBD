// Website customer account request handlers. Sessions live in httpOnly cookies.
import * as auth from './auth.service.js';
import { catchAsync } from '../../utils/catchAsync.js';
import { ok, created } from '../../utils/ApiResponse.js';
import { CUSTOMER_COOKIES, setCustomerCookies, clearCustomerCookies } from '../../config/cookies.js';

async function signIn(req, res, customer, status = 200) {
  setCustomerCookies(res, await auth.startSession(customer, req));
  return ok(res, { user: auth.publicCustomer(customer) }, status);
}

// name, email, phone, password → code emailed → { email }
export const register = catchAsync(async (req, res) => created(res, await auth.register(req.valid.body)));

// code → verified + signed in
export const verifyEmail = catchAsync(async (req, res) => signIn(req, res, await auth.verifyEmail(req.valid.body)));

export const resendVerification = catchAsync(async (req, res) => {
  await auth.resendVerification(req.valid.body.email);
  ok(res, { sent: true });
});

export const login = catchAsync(async (req, res) => signIn(req, res, await auth.login(req.valid.body)));

export const refresh = catchAsync(async (req, res) => {
  try {
    const { customer, ...tokens } = await auth.refreshSession(req.cookies?.[CUSTOMER_COOKIES.refresh.name]);
    setCustomerCookies(res, tokens);
    ok(res, { user: auth.publicCustomer(customer) });
  } catch (err) {
    clearCustomerCookies(res);
    throw err;
  }
});

export const logout = catchAsync(async (req, res) => {
  await auth.endSessionByRefresh(req.cookies?.[CUSTOMER_COOKIES.refresh.name]);
  clearCustomerCookies(res);
  ok(res, null, 204);
});

export const me = (req, res) => ok(res, { user: auth.publicCustomer(req.customer) });

// ── forgot password ──
export const forgotPassword = catchAsync(async (req, res) => {
  await auth.requestPasswordReset(req.valid.body.email);
  ok(res, { sent: true }); // same answer for every email
});

export const verifyResetCode = catchAsync(async (req, res) => ok(res, await auth.verifyResetCode(req.valid.body)));

export const resetPassword = catchAsync(async (req, res) => {
  await auth.resetPassword(req.valid.body);
  clearCustomerCookies(res);
  ok(res, { reset: true });
});
