// Admin: /api/v1/admin/customers — list, detail, block / unblock.
// (Customers sign up and sign in through the auth module: /api/v1/auth.)
import { Router } from 'express';
import * as customer from './customer.controller.js';

export const customerAdminRoutes = Router();

customerAdminRoutes.get('/', customer.list);
customerAdminRoutes.get('/:id', customer.getOne);
customerAdminRoutes.patch('/:id/status', customer.setStatus);
