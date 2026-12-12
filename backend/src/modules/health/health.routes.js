// GET /api/v1/health — for uptime monitors (not logged, see app.js).
import { Router } from 'express';
import { health } from './health.controller.js';

export const healthRoutes = Router();

healthRoutes.get('/', health);
