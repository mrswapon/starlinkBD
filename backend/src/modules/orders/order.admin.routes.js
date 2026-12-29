// Admin: /api/v1/admin/orders — list, detail, status change (backend.md §8.2), internal notes.
import { Router } from 'express';
import * as order from './order.controller.js';

export const orderAdminRoutes = Router();

orderAdminRoutes.get('/', order.list);
orderAdminRoutes.get('/:id', order.getOne);
orderAdminRoutes.patch('/:id/status', order.changeStatus);
orderAdminRoutes.post('/:id/notes', order.addNote);
