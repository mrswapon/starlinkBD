// Website: /api/v1/notifications — the signed-in customer's order updates (bell).
import { Router } from 'express';
import { requireCustomer } from '../../middlewares/auth.js';
import * as notification from './notification.controller.js';

export const notificationRoutes = Router();
notificationRoutes.use(requireCustomer);

notificationRoutes.get('/', notification.list);
notificationRoutes.post('/read', notification.markAllRead);
