// Placing an order (backend.md §8.1).
// Prices, fees and stock come from the DATABASE, never from the browser.
// Stock is taken inside a transaction with a "stock >= qty" condition, so two
// orders can never sell the same last item. No payment: the team calls the customer.
import mongoose from 'mongoose';
import { Order } from './order.model.js';
import { nextSeq } from './counter.model.js';
import { Product } from '../products/product.model.js';
import { Plan } from '../plans/plan.model.js';
import { Settings } from '../settings/settings.model.js';
import { Customer } from '../customers/customer.model.js';
import { ApiError } from '../../utils/ApiError.js';
import { isId } from '../../utils/content.js';
import { createAlert, notifyCustomer } from '../../utils/notify.js';
import { EMAIL, BD_PHONE } from '../../utils/schema.js';

const clean = (v, max = 1000) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const fail = (message, field) => ApiError.badRequest(message, field ? { field, code: field } : { code: 'ORDER_REJECTED' });

function contactAndAddress(contact = {}, address = {}) {
  const email = clean(contact.email, 120).toLowerCase();
  const name = [clean(contact.firstName, 40), clean(contact.lastName, 40)].filter(Boolean).join(' ');
  const phone = clean(contact.phone, 20).replace(/[\s-]/g, '');
  if (!EMAIL.test(email) || !name || !phone) throw fail('Please complete your contact information.');
  if (!BD_PHONE.test(phone)) throw fail('Enter a valid Bangladeshi number, e.g. 01712 345678.', 'phone');
  if (!clean(address.line1) || !clean(address.city) || !clean(address.district)) throw fail('Please complete your shipping address.');
  const shippingAddress = {
    line1: clean(address.line1, 120), line2: clean(address.line2, 120), line3: clean(address.line3, 120),
    city: clean(address.city, 60), district: clean(address.district, 60), postcode: clean(address.postcode, 10), country: 'Bangladesh',
  };
  return { email, name, phone, shippingAddress };
}

// body: { kind: 'plan' | 'shop', service, planId, cart: [{ slug, qty }], contact, address }
export async function placeOrder(customer, body) {
  const kind = body.kind === 'plan' ? 'plan' : 'shop';
  const { email, name, phone, shippingAddress } = contactAndAddress(body.contact, body.address);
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
      const deliveryFee = settings.shippingFee ?? 0;
      const seq = await nextSeq('order', session);
      [order] = await Order.create(
        [{
          orderNo: `SB-${seq}`,
          kind,
          service: kind === 'plan' ? clean(body.service, 20) : '',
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
