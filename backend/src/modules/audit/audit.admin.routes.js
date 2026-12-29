// Admin: GET /api/v1/admin/audit-logs — activity log, super admins only.
import { Router } from 'express';
import { authorize } from '../../middlewares/authorize.js';
import { validate } from '../../middlewares/validate.js';
import { auditListQuery } from './audit.validation.js';
import * as audit from './audit.controller.js';

export const auditAdminRoutes = Router();

auditAdminRoutes.get('/', authorize('super_admin'), validate({ query: auditListQuery }), audit.list);
