// Website: GET /api/v1/plans — published plans, in order.
import { Router } from 'express';
import * as plan from './plan.controller.js';

export const planRoutes = Router();

planRoutes.get('/', plan.listPublished);
