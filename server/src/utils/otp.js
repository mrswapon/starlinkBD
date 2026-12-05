// 6-digit email codes (backend.md §5 otps): hashed with OTP_SECRET, 10 minutes,
// max 5 tries, one active code per email + purpose (a new code replaces the old one).
import crypto from 'node:crypto';
import { Otp } from '../modules/auth/otp.model.js';
import { config } from '../config/env.js';
import { ApiError } from './ApiError.js';

export const OTP_LENGTH = 6;
export const OTP_MINUTES = 10;
const MAX_TRIES = 5;

const hash = (email, purpose, code) => crypto.createHmac('sha256', config.auth.otpSecret).update(`${purpose}:${email}:${code}`).digest('hex');

export async function createOtp(email, purpose) {
  const code = String(crypto.randomInt(0, 10 ** OTP_LENGTH)).padStart(OTP_LENGTH, '0');
  await Otp.findOneAndUpdate(
    { email, purpose },
    { codeHash: hash(email, purpose, code), attempts: 0, expiresAt: new Date(Date.now() + OTP_MINUTES * 60 * 1000) },
    { upsert: true, setDefaultsOnInsert: true }
  );
  return code;
}

// Was a code for this email + purpose sent less than `seconds` ago? (resend throttle)
export async function sentRecently(email, purpose, seconds = 60) {
  const row = await Otp.findOne({ email, purpose }, 'updatedAt');
  return !!row && Date.now() - row.updatedAt.getTime() < seconds * 1000;
}

// Correct → the code is used up. Wrong → counts a try (5 wrong = code gone).
export async function checkOtp(email, purpose, code) {
  const row = await Otp.findOne({ email, purpose }).select('+codeHash');
  if (!row || row.expiresAt < new Date()) throw ApiError.badRequest('This code has expired. Please request a new one.', { code: 'OTP_EXPIRED', field: 'code' });
  const given = Buffer.from(hash(email, purpose, String(code ?? '').trim()));
  const ok = given.length === Buffer.from(row.codeHash).length && crypto.timingSafeEqual(given, Buffer.from(row.codeHash));
  if (!ok) {
    row.attempts += 1;
    if (row.attempts >= MAX_TRIES) {
      await row.deleteOne();
      throw ApiError.badRequest('Too many wrong attempts. Please request a new code.', { code: 'OTP_LOCKED', field: 'code' });
    }
    await row.save();
    throw ApiError.badRequest('That code is not correct. Check your email and try again.', { code: 'OTP_INVALID', field: 'code' });
  }
  await row.deleteOne();
}
