// Website: GET /api/v1/services — published services, in order.
import { Router } from 'express';
import * as service from './service.controller.js';

export const serviceRoutes = Router();

serviceRoutes.get('/', service.listPublished);
