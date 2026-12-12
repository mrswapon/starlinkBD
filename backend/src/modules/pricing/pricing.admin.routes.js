// Admin: /api/v1/admin/pricing — read + save the setup price.
import { Router } from 'express';
import * as pricing from './pricing.controller.js';

export const pricingAdminRoutes = Router();

pricingAdminRoutes.get('/', pricing.get);
pricingAdminRoutes.put('/', pricing.save);
