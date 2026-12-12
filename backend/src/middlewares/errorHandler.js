// Central error handler → { success:false, message, code, field } (backend.md §9).
// Unknown errors become a generic 500: details go to the log, never to the client.
import { ZodError } from 'zod';
import mongoose from 'mongoose';
import { ApiError } from '../utils/ApiError.js';
import { captureError } from '../services/monitor.js';

const GENERIC = 'Something went wrong. Please try again.';

function toApiError(err) {
  if (err instanceof ApiError) return err;

  if (err instanceof ZodError) {
    const first = err.issues[0];
    return new ApiError(400, first?.message || 'Please check the form.', {
      code: 'VALIDATION',
      field: first?.path?.join('.') || undefined,
    });
  }

  // Body problems found by express.json()
  if (err.type === 'entity.parse.failed') return new ApiError(400, 'Invalid JSON body.', { code: 'BAD_JSON' });
  if (err.type === 'entity.too.large') return new ApiError(413, 'Request is too large.', { code: 'TOO_LARGE' });

  // Mongoose
  if (err instanceof mongoose.Error.CastError) return ApiError.notFound();
  if (err instanceof mongoose.Error.ValidationError) {
    const [field, e] = Object.entries(err.errors)[0] ?? [];
    return new ApiError(400, e?.message || 'Please check the form.', { code: 'VALIDATION', field });
  }
  if (err?.code === 11000) {
    const field = Object.keys(err.keyPattern ?? {})[0];
    return new ApiError(409, 'This value is already in use.', { code: 'DUPLICATE', field });
  }
  const dbDown = /buffering timed out|before initial connection|Client must be connected/i.test(err?.message ?? '');
  if (err instanceof mongoose.Error.MongooseServerSelectionError || err?.name === 'MongoNotConnectedError' || dbDown) {
    return new ApiError(503, 'The service is temporarily unavailable. Please try again shortly.', { code: 'DB_UNAVAILABLE' });
  }
  return null;
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  const known = toApiError(err);
  const status = known?.status ?? 500;

  if (status >= 500) {
    req.log?.error({ err }, 'Request failed');
    if (status === 500) captureError(err, req); // 503 = database down: the uptime check reports that
  }
  else req.log?.debug({ code: known.code }, known.message);

  if (res.headersSent) return;
  res.status(status).json({
    success: false,
    message: known?.message ?? GENERIC,
    ...(known?.code && { code: known.code }),
    ...(known?.field && { field: known.field }),
    ...(known?.details && { details: known.details }),
  });
}
