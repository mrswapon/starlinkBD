// Admin: /api/v1/admin/requests (support form) and /api/v1/admin/price-checks (leads):
// list, change status / assignee, internal notes.
import { Router } from 'express';
import { adminHandlers } from './request.controller.js';

function requestAdminRouter(kind) {
  const handlers = adminHandlers(kind);
  const r = Router();
  r.get('/', handlers.list);
  r.patch('/:id', handlers.update);
  r.post('/:id/notes', handlers.addNote);
  return r;
}

export const supportRequestAdminRoutes = requestAdminRouter('support');
export const priceCheckAdminRoutes = requestAdminRouter('priceCheck');
