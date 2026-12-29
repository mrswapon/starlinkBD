// Admin: /api/v1/admin/alerts (bell + Recent alerts), /admin/alerts/seen,
//        /admin/alert-settings (super admins only)
import { Router } from 'express';
import { authorize } from '../../middlewares/authorize.js';
import { validate } from '../../middlewares/validate.js';
import { alertListQuery } from './alert.validation.js';
import * as alert from './alert.controller.js';

export const alertAdminRoutes = Router();

alertAdminRoutes.get('/alerts', validate({ query: alertListQuery }), alert.list);
alertAdminRoutes.post('/alerts/seen', alert.markSeen);
alertAdminRoutes.get('/alert-settings', authorize('super_admin'), alert.getSettings);
alertAdminRoutes.put('/alert-settings', authorize('super_admin'), alert.saveSettings);
