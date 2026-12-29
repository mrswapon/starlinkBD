// Website (signed-in customer):
//   POST /api/v1/orders                 place an order (plan or shop cart)
//   GET  /api/v1/orders/mine            My orders
//   GET  /api/v1/orders/mine/:id        one order, by id or order number (SB-1001)
import { Router } from 'express';
import { validate } from '../../middlewares/validate.js';
import { requireCustomer } from '../../middlewares/auth.js';
import { formLimiter } from '../../middlewares/rateLimiter.js';
import { orderBody } from './order.validation.js';
import * as order from './order.controller.js';

export const orderRoutes = Router();

orderRoutes.post('/', formLimiter, requireCustomer, validate({ body: orderBody }), order.place);
orderRoutes.get('/mine', requireCustomer, order.myOrders);
orderRoutes.get('/mine/:id', requireCustomer, order.myOrder);
