// Website: GET /api/v1/categories — every category, in shop order.
import { Router } from 'express';
import * as category from './category.controller.js';

export const categoryRoutes = Router();

categoryRoutes.get('/', category.list);
