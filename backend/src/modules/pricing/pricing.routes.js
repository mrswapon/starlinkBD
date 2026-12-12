// Website: GET /api/v1/pricing/quote?address= — setup price for an address (signed-in customer).
import { Router } from 'express';
import { validate } from '../../middlewares/validate.js';
import { requireCustomer } from '../../middlewares/auth.js';
import { quoteQuery } from './pricing.validation.js';
import * as pricing from './pricing.controller.js';

export const pricingRoutes = Router();

pricingRoutes.get('/quote', requireCustomer, validate({ query: quoteQuery }), pricing.quote);
