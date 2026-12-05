// Website actions that create data (backend.md Step 8, §7.1–7.2):
//   POST /orders                    (signed-in customer)
//   GET  /orders/mine, /orders/mine/:idOrOrderNo
//   POST /support-requests          (anyone; honeypot + rate limit)
//   GET  /pricing/quote?address=    (signed-in customer)
//   POST /price-checks              (signed-in customer)
import { Router } from 'express';
import { z } from 'zod';
import { validate } from '../middlewares/validate.js';
import { requireCustomer, optionalCustomer } from '../middlewares/auth.js';
import { formLimiter } from '../middlewares/rateLimiter.js';
import { catchAsync } from '../utils/catchAsync.js';
import { ok, created } from '../utils/ApiResponse.js';
import { placeOrder, toCustomerOrder, myOrders, myOrder } from '../modules/orders/order.service.js';
import { createSupportRequest, quote, recordPriceCheck } from '../modules/requests/request.service.js';

export const customerRouter = Router();

const str = (max) => z.string().max(max).optional();
const orderBody = z
  .object({
    kind: z.enum(['plan', 'shop']),
    service: str(20),
    planId: str(40),
    cart: z.array(z.object({ slug: z.string().max(80), qty: z.coerce.number().int().min(1).max(10) }).strip()).max(50).optional(),
    contact: z.object({ email: str(120), firstName: str(40), lastName: str(40), phone: str(20) }).strip(),
    address: z.object({ postcode: str(10), line1: str(120), line2: str(120), line3: str(120), city: str(60), district: str(60) }).strip(),
  })
  .strip(); // the website may send extra display fields; only these are used

customerRouter.post(
  '/orders',
  formLimiter,
  requireCustomer,
  validate({ body: orderBody }),
  catchAsync(async (req, res) => {
    const order = await placeOrder(req.customer, req.valid.body);
    created(res, { orderNo: order.orderNo, total: order.total, order: toCustomerOrder(order) });
  })
);

customerRouter.get('/orders/mine', requireCustomer, catchAsync(async (req, res) => ok(res, await myOrders(req.customer._id))));
customerRouter.get('/orders/mine/:id', requireCustomer, catchAsync(async (req, res) => ok(res, await myOrder(req.customer._id, req.params.id))));

customerRouter.post(
  '/support-requests',
  formLimiter,
  optionalCustomer,
  validate({ body: z.object({ name: str(200), phone: str(40), location: str(200), plan: str(100), message: str(2000), website: str(200) }).strict() }),
  catchAsync(async (req, res) => {
    // honeypot: a hidden field people never fill in — bots do. Pretend it worked.
    if (req.valid.body.website) return created(res, { received: true });
    const doc = await createSupportRequest(req.valid.body, req.customer);
    created(res, { received: true, id: String(doc._id), request: doc.toJSON() });
  })
);

customerRouter.get(
  '/pricing/quote',
  requireCustomer,
  validate({ query: z.object({ address: z.string().max(300) }).strict() }),
  catchAsync(async (req, res) => ok(res, await quote(req.valid.query.address)))
);

customerRouter.post(
  '/price-checks',
  formLimiter,
  requireCustomer,
  validate({ body: z.object({ address: z.string().max(300) }).strict() }),
  catchAsync(async (req, res) => {
    const { lead, created: isNew } = await recordPriceCheck(req.customer, req.valid.body.address);
    created(res, { created: isNew, lead: lead.toJSON() });
  })
);
