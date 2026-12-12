// Admin Customers page: list (with order counts + money spent), detail, block / unblock.
import mongoose from 'mongoose';
import { Customer } from './customer.model.js';
import { Order } from '../orders/order.model.js';
import { SupportRequest } from '../requests/supportRequest.model.js';
import { Session } from '../auth/session.model.js';
import { toAdminOrder } from '../orders/order.service.js';
import { toRequestJson } from '../requests/request.service.js';
import { findOr404 } from '../../utils/content.js';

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

export async function listCustomers() {
  const docs = await Customer.find().sort({ createdAt: -1 }).limit(5000);
  const map = await stats(docs.map((d) => d._id));
  return docs.map((d) => withStats(d, map));
}

export async function getCustomerDetail(id) {
  const c = await findOr404(Customer, id, 'Customer not found.');
  const [orders, requests, map] = await Promise.all([
    Order.find({ customer: c._id }).sort({ createdAt: -1 }),
    // requests linked to the account, or sent with the same phone number (our own filter → trusted)
    SupportRequest.find(c.phone ? mongoose.trusted({ $or: [{ customer: c._id }, { phone: c.phone }] }) : { customer: c._id }).sort({ createdAt: -1 }),
    stats([c._id]),
  ]);
  return { customer: withStats(c, map), orders: orders.map(toAdminOrder), requests: requests.map(toRequestJson) };
}

// Blocking signs the customer out everywhere right away
export async function setStatus(id, status) {
  const c = await findOr404(Customer, id, 'Customer not found.');
  c.status = status === 'blocked' ? 'blocked' : 'active';
  await c.save();
  if (c.status === 'blocked') await Session.deleteMany({ ownerType: 'customer', owner: c._id });
  return { customer: c, json: withStats(c, await stats([c._id])) };
}
