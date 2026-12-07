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

// Every API request, per IP. Generous on purpose: one admin page makes several API
// calls, and many mobile users in Bangladesh share one public IP (carrier NAT).
// The sensitive routes (sign-in, codes, forms, orders) have their own strict limits below.
export const apiLimiter = limiter(15, 3000, 'Too many requests. Please wait a moment and try again.');

// Sign-in attempts: per IP + email, so one person can't lock out others
// 10 per IP+email: the account itself locks after 5 wrong passwords (clearer message);
// this is the backstop for unknown emails and scripted guessing.
export const loginLimiter = limiter(15, 10, 'Too many sign-in attempts. Please wait 15 minutes and try again.', {
  // ipKeyGenerator groups IPv6 addresses by network, so users can't dodge the limit
  keyGenerator: (req) => `${ipKeyGenerator(req.ip)}|${String(req.body?.email ?? '').trim().toLowerCase()}`,
  skipSuccessfulRequests: true, // only failed attempts count
});

// Sending code emails (register, resend, forgot password, admin login resend): per IP + email
export const otpLimiter = limiter(60, 8, 'Too many codes requested. Please wait and try again later.', {
  keyGenerator: (req) => `${ipKeyGenerator(req.ip)}|${String(req.body?.email ?? req.body?.loginToken ?? '').trim().toLowerCase().slice(0, 200)}`,
});

// Checking codes (each code also locks itself after 5 wrong tries)
export const verifyLimiter = limiter(15, 30, 'Too many attempts. Please wait a few minutes and try again.');

// Public forms (support requests, orders)
export const formLimiter = limiter(60, 10, 'Too many submissions. Please try again later.');
