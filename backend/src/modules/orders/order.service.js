// Orders: placing one (backend.md §8.1), the customer's My orders, and the admin Orders page.
// Prices, fees and stock come from the DATABASE, never from the browser.
// Stock is taken inside a transaction with a "stock >= qty" condition, so two
// orders can never sell the same last item. No payment: the team calls the customer.
import mongoose from 'mongoose';
import { Order } from './order.model.js';
import { nextSeq } from './counter.model.js';
import { Product } from '../products/product.model.js';
import { Plan } from '../plans/plan.model.js';
import { Service } from '../services/service.model.js';
import { Settings } from '../settings/settings.model.js';
import { Customer } from '../customers/customer.model.js';
import { parseContactAndAddress, orderError as fail, NEXT_STATUS } from './order.validation.js';
import { ApiError } from '../../utils/ApiError.js';
import { isId, findOr404 } from '../../utils/content.js';
import { createAlert, notifyCustomer } from '../../services/notify.js';

const clean = (v, max = 1000) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

// body: { kind: 'plan' | 'shop' | 'service', service, planId, serviceId, cart: [{ slug, qty }], contact, address }
export async function placeOrder(customer, body) {
  const kind = body.kind === 'plan' ? 'plan' : body.kind === 'service' ? 'service' : 'shop';
  const { email, name, phone, shippingAddress } = parseContactAndAddress(body.contact, body.address);
  const settings = (await Settings.findById('site')) ?? new Settings();

  const session = await mongoose.startSession();
  let order;
  try {
    await session.withTransaction(async () => {
      let items = [];
      let monthly = null;

      if (kind === 'plan') {
        const plan = isId(body.planId) ? await Plan.findOne({ _id: body.planId, status: 'published' }).session(session) : null;
        if (!plan) throw fail('This plan is no longer available. Please choose another one.');
        items = [{ product: null, slug: '', name: `${plan.title} — Starlink kit`, price: plan.hardwareUpfront ?? 0, qty: 1 }];
        monthly = { plan: plan.title, service: plan.price, kit: plan.kitMonthly ?? 0, period: plan.billingPeriod };
      } else if (kind === 'service') {
        const svc = isId(body.serviceId) ? await Service.findOne({ _id: body.serviceId, status: 'published' }).session(session) : null;
        if (!svc) throw fail('This service is no longer available. Please choose another one.');
        items = [{ product: null, slug: '', name: svc.name, price: svc.price, qty: 1 }];
      } else {
        const lines = Array.isArray(body.cart) ? body.cart.slice(0, 50) : [];
        if (!lines.length) throw fail('Your cart is empty.');
        for (const line of lines) {
          const qty = Math.max(1, Math.min(10, Math.floor(Number(line?.qty)) || 1));
          const p = await Product.findOne({ slug: clean(line?.slug, 80).toLowerCase(), status: 'published' }).session(session);
          if (!p) throw fail('An item in your cart is no longer available. Please check your cart.');
          // take the stock only if enough is left (atomic, inside the transaction)
          const taken = await Product.updateOne({ _id: p._id, stockQty: mongoose.trusted({ $gte: qty }) }, { $inc: { stockQty: -qty } }, { session });
          if (taken.modifiedCount === 0) throw ApiError.conflict(`Only ${p.stockQty} × ${p.name} left in stock. Please update your cart.`, { code: 'OUT_OF_STOCK' });
          items.push({ product: p._id, slug: p.slug, name: p.name, price: p.price, qty });
        }
      }

      const subtotal = items.reduce((sum, it) => sum + it.price * it.qty, 0);
      const deliveryFee = kind === 'service' ? 0 : (settings.shippingFee ?? 0); // services have no shipping
      const seq = await nextSeq('order', session);
      [order] = await Order.create(
        [{
          orderNo: `SB-${seq}`,
          kind,
          service: kind === 'plan' ? clean(body.service, 20) : '', // 'home' | 'anywhere' (plan orders)
          customer: customer._id,
          customerName: name,
          email,
          phone,
          shippingAddress,
          items,
          monthly,
          subtotal,
          deliveryFee,
          total: subtotal + deliveryFee,
          status: 'pending',
          statusHistory: [{ status: 'pending', at: new Date(), by: 'Customer' }],
        }],
        { session }
      );
      await Customer.updateOne(
        { _id: customer._id },
        { $set: { district: shippingAddress.district, ...(customer.phone ? {} : { phone }) } },
        { session }
      );
    });
  } finally {
    await session.endSession();
  }

  // after the commit: alert for the team + the customer's bell (emails come in Step 10)
  await createAlert({
    type: 'order',
    title: `${order.orderNo} · ${order.customerName}`,
    detail: `৳ ${new Intl.NumberFormat('en-IN').format(order.total)} · ${order.shippingAddress.district}`,
    href: `/orders/${order._id}`,
    entityId: order._id,
  });
  await notifyCustomer(order, 'pending');
  return order;
}

// What the customer may see of an order (no internal notes, no admin names)
export function toCustomerOrder(doc) {
  const o = doc.toJSON();
  const a = o.shippingAddress ?? {};
  return {
    id: o.id,
    orderNo: o.orderNo,
    kind: o.kind,
    service: o.service,
    customerName: o.customerName,
    email: o.email,
    phone: o.phone,
    shippingAddress: a,
    address: [a.line1, a.line2, a.line3, a.city, a.district, a.postcode].filter(Boolean).join(', '),
    items: o.items.map((it) => ({ productId: it.product ? String(it.product) : null, slug: it.slug, name: it.name, price: it.price, qty: it.qty })),
    monthly: o.monthly,
    subtotal: o.subtotal,
    deliveryFee: o.deliveryFee,
    total: o.total,
    status: o.status,
    cancelReason: o.cancelReason,
    statusHistory: o.statusHistory.map((h) => ({ status: h.status, at: h.at, note: h.note })),
    createdAt: o.createdAt,
    updatedAt: o.updatedAt,
  };
}

export async function myOrders(customerId) {
  const docs = await Order.find({ customer: customerId }).sort({ createdAt: -1 }).limit(200);
  return docs.map(toCustomerOrder);
}

// by id or by order number — only the owner's order, otherwise 404
export async function myOrder(customerId, idOrNo) {
  const key = String(idOrNo ?? '');
  const filter = /^SB-\d+$/i.test(key) ? { orderNo: key.toUpperCase() } : isId(key) ? { _id: key } : null;
  const doc = filter ? await Order.findOne({ ...filter, customer: customerId }) : null;
  if (!doc) throw ApiError.notFound('Order not found.');
  return toCustomerOrder(doc);
}

// Admin view: everything, plus the customer link, internal notes and who changed what
export function toAdminOrder(doc) {
  const o = doc.toJSON();
  const base = toCustomerOrder(doc);
  return {
    ...base,
    customerId: o.customer ? String(o.customer._id ?? o.customer) : null,
    statusHistory: o.statusHistory.map((h) => ({ status: h.status, at: h.at, by: h.by, note: h.note })),
    notes: (o.notes ?? []).map((n) => ({ id: String(n._id), text: n.text, by: n.by, at: n.at })),
  };
}

// ── admin ──
export async function listAll() {
  const docs = await Order.find().sort({ createdAt: -1 }).limit(2000);
  return docs.map(toAdminOrder);
}

export const getById = (id) => findOr404(Order, id, 'Order not found.');

// pending → confirmed / cancelled, confirmed → completed / cancelled.
// Cancelling puts shop items back in stock (same transaction).
export async function changeStatus(id, { status, reason, by }) {
  const session = await mongoose.startSession();
  let order;
  try {
    await session.withTransaction(async () => {
      order = await getById(id);
      order = await Order.findById(order._id).session(session);
      if (!(NEXT_STATUS[order.status] ?? []).includes(status)) {
        throw ApiError.conflict(`An order that is ${order.status} can’t be changed to ${status}.`, { code: 'BAD_STATUS' });
      }
      order.status = status;
      order.statusHistory.push({ status, at: new Date(), by, note: reason });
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
  await notifyCustomer(order, status); // website bell + email / SMS
  return order;
}

export async function addNote(id, text, by) {
  if (!text) throw ApiError.badRequest('Write a note first.', { field: 'note', code: 'note' });
  const order = await getById(id);
  order.notes.push({ text, by, at: new Date() });
  await order.save();
  return order;
}
