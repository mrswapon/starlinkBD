// Website:
//   POST /api/v1/support-requests   anyone (honeypot + rate limit)
//   POST /api/v1/price-checks       signed-in customer
import { Router } from 'express';
import { validate } from '../../middlewares/validate.js';
import { requireCustomer, optionalCustomer } from '../../middlewares/auth.js';
import { formLimiter } from '../../middlewares/rateLimiter.js';
import { supportRequestBody, priceCheckBody } from './request.validation.js';
import * as request from './request.controller.js';

export const supportRequestRoutes = Router();
supportRequestRoutes.post('/', formLimiter, optionalCustomer, validate({ body: supportRequestBody }), request.createSupportRequest);

export const priceCheckRoutes = Router();
priceCheckRoutes.post('/', formLimiter, requireCustomer, validate({ body: priceCheckBody }), request.createPriceCheck);
