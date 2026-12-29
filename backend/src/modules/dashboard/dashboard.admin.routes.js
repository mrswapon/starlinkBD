// Admin: /api/v1/admin/dashboard, /admin/counts (sidebar badges), /admin/earnings
import { Router } from 'express';
import { validate } from '../../middlewares/validate.js';
import { earningsQuery } from './dashboard.validation.js';
import * as dashboard from './dashboard.controller.js';

export const dashboardAdminRoutes = Router();

dashboardAdminRoutes.get('/counts', dashboard.counts);
dashboardAdminRoutes.get('/dashboard', dashboard.dashboard);
dashboardAdminRoutes.get('/earnings', validate({ query: earningsQuery }), dashboard.earnings);
