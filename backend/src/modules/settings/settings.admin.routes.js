// Admin: /api/v1/admin/settings — read + save all site texts (English + Bangla).
import { Router } from 'express';
import * as settings from './settings.controller.js';

export const settingsAdminRoutes = Router();

settingsAdminRoutes.get('/', settings.get);
settingsAdminRoutes.put('/', settings.save);
