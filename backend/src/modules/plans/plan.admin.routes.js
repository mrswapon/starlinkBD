// Admin: /api/v1/admin/plans — list (incl. drafts), create, update, delete, reorder.
import { Router } from 'express';
import * as plan from './plan.controller.js';

export const planAdminRoutes = Router();

planAdminRoutes.get('/', plan.list);
planAdminRoutes.post('/', plan.create);
planAdminRoutes.put('/:id', plan.update);
planAdminRoutes.delete('/:id', plan.remove);
planAdminRoutes.post('/:id/move', plan.move);
