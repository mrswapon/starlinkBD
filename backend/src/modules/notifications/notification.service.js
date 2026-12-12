// The signed-in customer's order updates (website bell).
import { Notification } from './notification.model.js';

const toJson = (n) => ({ id: String(n._id), orderId: String(n.order), orderNo: n.orderNo, status: n.status, reason: n.reason, createdAt: n.createdAt, readAt: n.readAt });

export async function listForCustomer(customerId) {
  const docs = await Notification.find({ customer: customerId }).sort({ createdAt: -1 }).limit(50);
  return docs.map(toJson);
}

export async function markAllRead(customerId) {
  await Notification.updateMany({ customer: customerId, readAt: null }, { readAt: new Date() });
}
