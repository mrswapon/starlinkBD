// Admin: /api/v1/admin/categories — create, rename, delete (blocked while used), reorder.
import { Router } from 'express';
import * as category from './category.controller.js';

export const categoryAdminRoutes = Router();

categoryAdminRoutes.get('/', category.list);
categoryAdminRoutes.post('/', category.create);
categoryAdminRoutes.put('/:id', category.update);
categoryAdminRoutes.delete('/:id', category.remove);
categoryAdminRoutes.post('/:id/move', category.move);
