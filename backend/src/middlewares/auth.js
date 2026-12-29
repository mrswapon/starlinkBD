// requireAdmin: valid admin access cookie + the admin is still active + the session
// still exists (so "sign out everywhere", a password change or deactivation take
// effect on the next request). Sets req.admin and req.sessionId.
// requireCustomer / optionalCustomer (Step 7): same checks for website customers → req.customer.
import { Admin } from '../modules/admins/admin.model.js';
import { Customer } from '../modules/customers/customer.model.js';
import { Session } from '../modules/auth/session.model.js';
import { ADMIN_COOKIES, CUSTOMER_COOKIES } from '../config/cookies.js';
import { verifyToken } from '../utils/tokens.js';
import { ApiError } from '../utils/ApiError.js';
import { catchAsync } from '../utils/catchAsync.js';

export const requireAdmin = catchAsync(async (req, res, next) => {
  const token = req.cookies?.[ADMIN_COOKIES.access.name];
  if (!token) throw ApiError.unauthorized(undefined, { code: 'UNAUTHENTICATED' });
  const p = verifyToken('access', token); // expired → 401 TOKEN_EXPIRED → the browser refreshes once
  if (p.type !== 'admin') throw ApiError.unauthorized(undefined, { code: 'UNAUTHENTICATED' });

  const [admin, session] = await Promise.all([Admin.findById(p.sub), Session.exists({ _id: p.sid, ownerType: 'admin', owner: p.sub })]);
  if (!admin || admin.status !== 'active' || !session) throw ApiError.unauthorized('Your session has ended. Please sign in again.', { code: 'UNAUTHENTICATED' });

  req.admin = admin;
  req.sessionId = p.sid;
  next();
});

async function loadCustomer(req) {
  const token = req.cookies?.[CUSTOMER_COOKIES.access.name];
  if (!token) throw ApiError.unauthorized(undefined, { code: 'UNAUTHENTICATED' });
  const p = verifyToken('access', token); // expired → 401 TOKEN_EXPIRED → the browser refreshes once
  if (p.type !== 'customer') throw ApiError.unauthorized(undefined, { code: 'UNAUTHENTICATED' });
  const [customer, session] = await Promise.all([Customer.findById(p.sub), Session.exists({ _id: p.sid, ownerType: 'customer', owner: p.sub })]);
  if (!customer || customer.status === 'blocked' || !session) throw ApiError.unauthorized('Your session has ended. Please sign in again.', { code: 'UNAUTHENTICATED' });
  req.customer = customer;
  req.sessionId = p.sid;
}

export const requireCustomer = catchAsync(async (req, res, next) => {
  await loadCustomer(req);
  next();
});

// Guests allowed; a signed-in customer is attached when the cookie is valid
export const optionalCustomer = catchAsync(async (req, res, next) => {
  try {
    await loadCustomer(req);
  } catch {
    req.customer = null;
  }
  next();
});
