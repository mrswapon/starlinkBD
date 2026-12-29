// Admin: /api/v1/admin/services — list (incl. drafts), create, update, delete, reorder.
import { Router } from 'express';
import * as service from './service.controller.js';

export const serviceAdminRoutes = Router();

serviceAdminRoutes.get('/', service.list);
serviceAdminRoutes.post('/', service.create);
serviceAdminRoutes.put('/:id', service.update);
serviceAdminRoutes.delete('/:id', service.remove);
serviceAdminRoutes.post('/:id/move', service.move);
