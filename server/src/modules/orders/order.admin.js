// /api/v1/admin/orders — list, detail, status change (backend.md §8.2), internal notes.
import { Router } from 'express';
import mongoose from 'mongoose';
import { Order } from './order.model.js';
import { Product } from '../products/product.model.js';
import { toAdminOrder } from './order.service.js';
import { catchAsync } from '../../utils/catchAsync.js';
import { ok } from '../../utils/ApiResponse.js';
import { ApiError } from '../../utils/ApiError.js';
import { audit } from '../../utils/audit.js';
import { notifyCustomer } from '../../utils/notify.js';
import { findOr404 } from '../../utils/content.js';

export const orderAdmin = Router();

// Allowed moves (same as nextStatuses() on the website)
export const NEXT = { pending: ['confirmed', 'cancelled'], confirmed: ['completed', 'cancelled'], completed: [], cancelled: [] };
const clean = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

orderAdmin.get(
  '/',
  catchAsync(async (req, res) => {
    const docs = await Order.find().sort({ createdAt: -1 }).limit(2000);
    ok(res, docs.map(toAdminOrder));
  })
);

orderAdmin.get('/:id', catchAsync(async (req, res) => ok(res, toAdminOrder(await findOr404(Order, req.params.id, 'Order not found.')))));

// { status, reason? } — cancelling puts shop items back in stock (same transaction)
orderAdmin.patch(
  '/:id/status',
  catchAsync(async (req, res) => {
    const status = String(req.body?.status ?? '');
    const reason = status === 'cancelled' ? clean(req.body?.reason, 300) : '';
    const session = await mongoose.startSession();
    let order;
    try {
      await session.withTransaction(async () => {
        order = await findOr404(Order, req.params.id, 'Order not found.');
        order = await Order.findById(order._id).session(session);
        if (!(NEXT[order.status] ?? []).includes(status)) {
          throw ApiError.conflict(`An order that is ${order.status} can’t be changed to ${status}.`, { code: 'BAD_STATUS' });
        }
        order.status = status;
        order.statusHistory.push({ status, at: new Date(), by: req.admin.name, note: reason });
        if (status === 'cancelled') {
          order.cancelReason = reason;
          for (const it of order.items) {
            if (it.product) await Product.updateOne({ _id: it.product }, { $inc: { stockQty: it.qty } }, { session });
          }
        }
        await order.save({ session });
      });
    } finally {
      await session.endSession();
    }
    await audit(req, 'Updated order status', { entity: 'order', entityId: order._id, summary: `${order.orderNo} → ${status}` });
    await notifyCustomer(order, status); // website bell (email in Step 10)
    ok(res, toAdminOrder(order));
  })
);

orderAdmin.post(
  '/:id/notes',
  catchAsync(async (req, res) => {
    const text = clean(req.body?.text, 1000);
    if (!text) throw ApiError.badRequest('Write a note first.', { field: 'note', code: 'note' });
    const order = await findOr404(Order, req.params.id, 'Order not found.');
    order.notes.push({ text, by: req.admin.name, at: new Date() });
    await order.save();
    ok(res, toAdminOrder(order));
  })
);
