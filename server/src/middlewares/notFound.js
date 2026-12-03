import { ApiError } from '../utils/ApiError.js';

// Unknown API route → 404 JSON (same shape as every other error)
export const notFound = (req, res, next) => next(ApiError.notFound('This API route does not exist.'));
