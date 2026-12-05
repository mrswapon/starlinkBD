// /api/v1/admin/customers — list (with order counts + spent), detail, block / unblock.
import { Router } from 'express';
import mongoose from 'mongoose';
import { Customer } from './customer.model.js';
import { Order } from '../orders/order.model.js';
import { SupportRequest } from '../requests/supportRequest.model.js';
import { Session } from '../auth/session.model.js';
import { toAdminOrder } from '../orders/order.service.js';
import { toRequestJson } from '../requests/request.admin.js';
import { catchAsync } from '../../utils/catchAsync.js';
import { ok } from '../../utils/ApiResponse.js';
import { audit } from '../../utils/audit.js';
import { findOr404 } from '../../utils/content.js';

export const customerAdmin = Router();

// orderCount = all orders, totalSpent = everything not cancelled
async function stats(ids) {
  const match = ids ? { customer: mongoose.trusted({ $in: ids }) } : {};
  const rows = await Order.aggregate([
    { $match: match },
    { $group: { _id: '$customer', orderCount: { $sum: 1 }, totalSpent: { $sum: { $cond: [{ $ne: ['$status', 'cancelled'] }, '$total', 0] } } } },
  ]);
  return new Map(rows.map((r) => [String(r._id), r]));
}

const withStats = (c, map) => ({ ...c.toJSON(), orderCount: map.get(String(c._id))?.orderCount ?? 0, totalSpent: map.get(String(c._id))?.totalSpent ?? 0 });

customerAdmin.get(
  '/',
  catchAsync(async (req, res) => {
    const docs = await Customer.find().sort({ createdAt: -1 }).limit(5000);
    const map = await stats(docs.map((d) => d._id));
    ok(res, docs.map((d) => withStats(d, map)));
  })
);

customerAdmin.get(
  '/:id',
  catchAsync(async (req, res) => {
    const c = await findOr404(Customer, req.params.id, 'Customer not found.');
    const [orders, requests, map] = await Promise.all([
      Order.find({ customer: c._id }).sort({ createdAt: -1 }),
      // requests linked to the account, or sent with the same phone number (our own filter → trusted)
      SupportRequest.find(c.phone ? mongoose.trusted({ $or: [{ customer: c._id }, { phone: c.phone }] }) : { customer: c._id }).sort({ createdAt: -1 }),
      stats([c._id]),
    ]);
    ok(res, { customer: withStats(c, map), orders: orders.map(toAdminOrder), requests: requests.map(toRequestJson) });
  })
);

// Blocking signs the customer out everywhere right away
customerAdmin.patch(
  '/:id/status',
  catchAsync(async (req, res) => {
    const c = await findOr404(Customer, req.params.id, 'Customer not found.');
    c.status = req.body?.status === 'blocked' ? 'blocked' : 'active';
    await c.save();
    if (c.status === 'blocked') await Session.deleteMany({ ownerType: 'customer', owner: c._id });
    await audit(req, c.status === 'blocked' ? 'Blocked customer' : 'Unblocked customer', { entity: 'customer', entityId: c._id, summary: c.name });
    ok(res, withStats(c, await stats([c._id])));
  })
);
