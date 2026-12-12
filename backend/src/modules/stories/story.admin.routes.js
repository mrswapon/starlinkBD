// Admin: /api/v1/admin/stories — list (incl. drafts), create, update, delete, reorder.
import { Router } from 'express';
import * as story from './story.controller.js';

export const storyAdminRoutes = Router();

storyAdminRoutes.get('/', story.list);
storyAdminRoutes.post('/', story.create);
storyAdminRoutes.put('/:id', story.update);
storyAdminRoutes.delete('/:id', story.remove);
storyAdminRoutes.post('/:id/move', story.move);
