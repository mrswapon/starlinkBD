// authorize('super_admin') — use after requireAdmin.
import { ApiError } from '../utils/ApiError.js';

export const authorize = (...roles) => (req, res, next) => {
  if (!req.admin || !roles.includes(req.admin.role)) return next(ApiError.forbidden());
  next();
};
