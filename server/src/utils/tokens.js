// Tokens: short JWTs (access, login step, password reset) + random refresh tokens
// stored only as hashes.
import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';
import { ACCESS_MINUTES } from '../config/cookies.js';
import { ApiError } from './ApiError.js';

const ISSUER = 'starlinkbd';

// purpose: 'access' | 'admin_login' | 'admin_reset' | …  (a token of one kind can't be used as another)
export function signToken(purpose, payload, expiresIn) {
  return jwt.sign({ ...payload, pur: purpose }, config.auth.accessSecret, { expiresIn, issuer: ISSUER, algorithm: 'HS256' });
}

// Returns the payload, or throws a 401 ApiError (code TOKEN_EXPIRED when only the time ran out)
export function verifyToken(purpose, token, { expiredMessage = 'Your session has expired. Please sign in again.' } = {}) {
  try {
    const p = jwt.verify(token ?? '', config.auth.accessSecret, { issuer: ISSUER, algorithms: ['HS256'] });
    if (p.pur !== purpose) throw new Error('wrong purpose');
    return p;
  } catch (err) {
    if (err.name === 'TokenExpiredError') throw ApiError.unauthorized(expiredMessage, { code: 'TOKEN_EXPIRED' });
    throw ApiError.unauthorized(undefined, { code: 'UNAUTHENTICATED' });
  }
}

export const signAccessToken = (payload) => signToken('access', payload, `${ACCESS_MINUTES}m`);

export const randomToken = (bytes = 32) => crypto.randomBytes(bytes).toString('base64url');
export const sha256 = (value) => crypto.createHash('sha256').update(String(value)).digest('hex');
