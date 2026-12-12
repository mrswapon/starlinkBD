// Blocks MongoDB operator injection: rejects any body/params key that starts with
// "$" or contains "." (e.g. {"email": {"$gt": ""}}). Replaces express-mongo-sanitize,
// which doesn't work with Express 5. Mongoose's sanitizeFilter is a second layer.
import { ApiError } from '../utils/ApiError.js';

function hasBadKey(value, depth = 0) {
  if (depth > 20) return true;
  if (Array.isArray(value)) return value.some((v) => hasBadKey(v, depth + 1));
  if (value && typeof value === 'object') {
    return Object.entries(value).some(([k, v]) => k.startsWith('$') || k.includes('.') || hasBadKey(v, depth + 1));
  }
  return false;
}

export function sanitize(req, res, next) {
  if (hasBadKey(req.body) || hasBadKey(req.params) || hasBadKey(req.query)) {
    return next(ApiError.badRequest('Invalid characters in request.', { code: 'BAD_INPUT' }));
  }
  next();
}
