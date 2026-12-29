// Admin: /api/v1/admin/requests — support requests: list, change status / assignee, internal notes.
import { Router } from 'express';
import * as request from './request.controller.js';

export const supportRequestAdminRoutes = Router();

supportRequestAdminRoutes.get('/', request.list);
supportRequestAdminRoutes.patch('/:id', request.update);
supportRequestAdminRoutes.post('/:id/notes', request.addNote);
