// Requests that change data must send JSON. Together with SameSite=Lax cookies this
// blocks cross-site form posts (CSRF), because HTML forms can't send application/json.
import { ApiError } from '../utils/ApiError.js';

const CHANGING = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export function jsonOnly(req, res, next) {
  const hasBody = Number(req.headers['content-length'] || 0) > 0 || req.headers['transfer-encoding'];
  if (CHANGING.has(req.method) && hasBody && !req.is('application/json')) {
    return next(new ApiError(415, 'Send the request as JSON.', { code: 'UNSUPPORTED_MEDIA_TYPE' }));
  }
  next();
}
