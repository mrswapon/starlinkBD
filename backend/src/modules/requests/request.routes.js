// Website: POST /api/v1/support-requests — "Talk to our team" (anyone; honeypot + rate limit)
import { Router } from 'express';
import { validate } from '../../middlewares/validate.js';
import { optionalCustomer } from '../../middlewares/auth.js';
import { formLimiter } from '../../middlewares/rateLimiter.js';
import { supportRequestBody } from './request.validation.js';
import * as request from './request.controller.js';

export const supportRequestRoutes = Router();
supportRequestRoutes.post('/', formLimiter, optionalCustomer, validate({ body: supportRequestBody }), request.createSupportRequest);
