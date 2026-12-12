// Admin: /api/v1/admin/products — list (incl. drafts), read, create, update, delete.
import { Router } from 'express';
import * as product from './product.controller.js';

export const productAdminRoutes = Router();

productAdminRoutes.get('/', product.list);
productAdminRoutes.get('/:id', product.getOne);
productAdminRoutes.post('/', product.create);
productAdminRoutes.put('/:id', product.update);
productAdminRoutes.delete('/:id', product.remove);
