// /api/v1/notifications — the signed-in customer's order updates (website bell).
import { Router } from 'express';
import { Notification } from './notification.model.js';
import { requireCustomer } from '../../middlewares/auth.js';
import { catchAsync } from '../../utils/catchAsync.js';
import { ok } from '../../utils/ApiResponse.js';

export const notificationRouter = Router();
notificationRouter.use(requireCustomer);

notificationRouter.get(
  '/',
  catchAsync(async (req, res) => {
    const docs = await Notification.find({ customer: req.customer._id }).sort({ createdAt: -1 }).limit(50);
    ok(res, docs.map((n) => ({ id: String(n._id), orderId: String(n.order), orderNo: n.orderNo, status: n.status, reason: n.reason, createdAt: n.createdAt, readAt: n.readAt })));
  })
);

notificationRouter.post(
  '/read',
  catchAsync(async (req, res) => {
    await Notification.updateMany({ customer: req.customer._id, readAt: null }, { readAt: new Date() });
    ok(res, null, 204);
  })
);

