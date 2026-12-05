// Cookie names + options (backend.md §6.1). All httpOnly, SameSite=Lax, Secure in production.
// The Path keeps admin cookies away from public endpoints (and the other way round).
import { config } from './env.js';

export const ACCESS_MINUTES = 15; // access JWT lifetime
export const ADMIN_SESSION_HOURS = 8; // no "remember me" for admins
export const CUSTOMER_SESSION_DAYS = 7; // renewed while the customer keeps using the site

const base = { httpOnly: true, sameSite: 'lax', secure: config.isProd };

export const ADMIN_COOKIES = {
  // the JWT inside expires after ACCESS_MINUTES; the cookie lives as long as the session,
  // so an expired token can always be refreshed (401 TOKEN_EXPIRED → POST /refresh)
  access: { name: 'sb_admin_at', options: { ...base, path: '/api/v1/admin' } },
  refresh: { name: 'sb_admin_rt', options: { ...base, path: '/api/v1/admin/auth' } }, // maxAge set per session
};

export const CUSTOMER_COOKIES = {
  access: { name: 'sb_at', options: { ...base, path: '/api/v1' } },
  refresh: { name: 'sb_rt', options: { ...base, path: '/api/v1/auth' } },
};

export function setCustomerCookies(res, { accessToken, refreshToken, expiresAt }) {
  res.cookie(CUSTOMER_COOKIES.access.name, accessToken, { ...CUSTOMER_COOKIES.access.options, expires: expiresAt });
  res.cookie(CUSTOMER_COOKIES.refresh.name, refreshToken, { ...CUSTOMER_COOKIES.refresh.options, expires: expiresAt });
}

export function clearCustomerCookies(res) {
  for (const c of Object.values(CUSTOMER_COOKIES)) res.clearCookie(c.name, c.options);
}

export function setAdminCookies(res, { accessToken, refreshToken, expiresAt }) {
  res.cookie(ADMIN_COOKIES.access.name, accessToken, { ...ADMIN_COOKIES.access.options, expires: expiresAt });
  res.cookie(ADMIN_COOKIES.refresh.name, refreshToken, { ...ADMIN_COOKIES.refresh.options, expires: expiresAt });
}

export function clearAdminCookies(res) {
  for (const c of Object.values(ADMIN_COOKIES)) res.clearCookie(c.name, c.options);
}
