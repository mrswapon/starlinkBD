// Rate limits (backend.md §11). In-memory store: fine for one server process.
// With several instances in production, switch to a shared store (e.g. rate-limit-mongo / Redis).
import { rateLimit, ipKeyGenerator } from 'express-rate-limit';
import { config } from '../config/env.js';

const limiter = (windowMinutes, limit, message, extra = {}) =>
  rateLimit({
    windowMs: windowMinutes * 60 * 1000,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    skip: () => config.isTest,
    handler: (req, res) => res.status(429).json({ success: false, message, code: 'RATE_LIMITED' }),
    ...extra,
  });

// Every API request
export const apiLimiter = limiter(15, 300, 'Too many requests. Please wait a moment and try again.');

// Sign-in attempts: per IP + email, so one person can't lock out others
export const loginLimiter = limiter(15, 5, 'Too many sign-in attempts. Please wait 15 minutes and try again.', {
  // ipKeyGenerator groups IPv6 addresses by network, so users can't dodge the limit
  keyGenerator: (req) => `${ipKeyGenerator(req.ip)}|${String(req.body?.email ?? '').trim().toLowerCase()}`,
});

// Sending codes (verify, reset, admin login)
export const otpLimiter = limiter(60, 5, 'Too many codes requested. Please wait and try again later.');

// Public forms (support requests, orders)
export const formLimiter = limiter(60, 10, 'Too many submissions. Please try again later.');
