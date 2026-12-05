// /api/v1/admin/dashboard, /admin/counts, /admin/earnings — numbers in Bangladesh time.
// Revenue = orders that aren't cancelled, counted on the day they were placed.
import { Router } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { Order } from '../orders/order.model.js';
import { Customer } from '../customers/customer.model.js';
import { Product } from '../products/product.model.js';
import { SupportRequest } from '../requests/supportRequest.model.js';
import { PriceCheck } from '../requests/priceCheck.model.js';
import { toAdminOrder } from '../orders/order.service.js';
import { toRequestJson } from '../requests/request.admin.js';
import { validate } from '../../middlewares/validate.js';
import { catchAsync } from '../../utils/catchAsync.js';
import { ok } from '../../utils/ApiResponse.js';
import { dhakaParts, dhakaStart, DAY } from '../../utils/dhaka.js';

export const dashboardAdmin = Router();
const T = (q) => mongoose.trusted(q);
const sum = (list) => list.reduce((s, o) => s + o.total, 0);

dashboardAdmin.get(
  '/counts',
  catchAsync(async (req, res) => {
    const [pendingOrders, support, leads] = await Promise.all([
      Order.countDocuments({ status: 'pending' }),
      SupportRequest.countDocuments({ status: T({ $ne: 'resolved' }) }),
      PriceCheck.countDocuments({ status: 'new' }),
    ]);
    ok(res, { pendingOrders, openRequests: support + leads });
  })
);

dashboardAdmin.get(
  '/dashboard',
  catchAsync(async (req, res) => {
    const now = new Date();
    const { y, m, d } = dhakaParts(now);
    const startToday = dhakaStart(y, m, d);
    const startMonth = dhakaStart(y, m, 1);
    const startPrevMonth = dhakaStart(y, m - 1, 1);
    const start14 = new Date(startToday.getTime() - 13 * DAY);
    // same number of days into last month, for a fair comparison
    const prevSameDay = new Date(Math.min(startMonth.getTime(), startPrevMonth.getTime() + (now.getTime() - startMonth.getTime())));

    const since = new Date(Math.min(startPrevMonth.getTime(), start14.getTime()));
    const [recentWindow, pendingOrders, ordersToday, newCustomers30d, openSupport, lowStock, recentOrders, openRequests] = await Promise.all([
      Order.find({ createdAt: T({ $gte: since }) }, 'total status createdAt'),
      Order.countDocuments({ status: 'pending' }),
      Order.countDocuments({ createdAt: T({ $gte: startToday }) }),
      Customer.countDocuments({ createdAt: T({ $gte: new Date(now.getTime() - 30 * DAY) }) }),
      SupportRequest.countDocuments({ status: T({ $ne: 'resolved' }) }),
      Product.find({ status: 'published', stockQty: T({ $lt: 5 }) }, 'name nameBn stockQty').sort({ stockQty: 1 }).limit(20),
      Order.find().sort({ createdAt: -1 }).limit(5),
      SupportRequest.find({ status: T({ $ne: 'resolved' }) }).sort({ createdAt: -1 }).limit(5),
    ]);
    const live = recentWindow.filter((o) => o.status !== 'cancelled');
    const between = (from, to) => live.filter((o) => o.createdAt >= from && o.createdAt < to);
    const days = Array.from({ length: 14 }, (_, i) => {
      const from = new Date(start14.getTime() + i * DAY);
      const list = between(from, new Date(from.getTime() + DAY));
      return { date: from.toISOString(), revenue: sum(list), orders: list.length };
    });
    ok(res, {
      ordersToday,
      pendingOrders,
      revenueMonth: sum(between(startMonth, new Date(8.64e15))),
      revenuePrevMonthToDate: sum(between(startPrevMonth, prevSameDay)),
      newCustomers30d,
      openSupport,
      lowStock: lowStock.map((p) => ({ id: String(p._id), name: p.name, nameBn: p.nameBn, stockQty: p.stockQty })),
      days,
      recentOrders: recentOrders.map(toAdminOrder),
      openRequests: openRequests.map(toRequestJson),
    });
  })
);

// Earnings: view 'day' (days of a month) | 'month' (months of a year) | 'year' (every year)
const earningsQuery = z
  .object({
    view: z.enum(['day', 'month', 'year']).default('day'),
    year: z.coerce.number().int().min(2000).max(2100).optional(),
    month: z.coerce.number().int().min(0).max(11).optional(),
    kind: z.enum(['all', 'plan', 'shop']).default('all'),
    basis: z.enum(['live', 'completed']).default('live'),
  })
  .strict();

dashboardAdmin.get(
  '/earnings',
  validate({ query: earningsQuery }),
  catchAsync(async (req, res) => {
    const { view, kind, basis } = req.valid.query;
    const today = dhakaParts();
    const year = req.valid.query.year ?? today.y;
    const month = req.valid.query.month ?? today.m;
    const first = await Order.findOne({}, 'createdAt').sort({ createdAt: 1 });
    const firstYear = Math.min(today.y, first ? dhakaParts(first.createdAt).y : today.y);
    const years = Array.from({ length: today.y - firstYear + 1 }, (_, i) => firstYear + i);

    let buckets;
    let period;
    if (view === 'day') {
      const n = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
      buckets = Array.from({ length: n }, (_, i) => [dhakaStart(year, month, i + 1), dhakaStart(year, month, i + 2)]);
      period = { from: dhakaStart(year, month, 1), to: dhakaStart(year, month + 1, 1), prevFrom: dhakaStart(year, month - 1, 1) };
    } else if (view === 'month') {
      buckets = Array.from({ length: 12 }, (_, i) => [dhakaStart(year, i, 1), dhakaStart(year, i + 1, 1)]);
      period = { from: dhakaStart(year, 0, 1), to: dhakaStart(year + 1, 0, 1), prevFrom: dhakaStart(year - 1, 0, 1) };
    } else {
      buckets = years.map((yy) => [dhakaStart(yy, 0, 1), dhakaStart(yy + 1, 0, 1)]);
      period = { from: dhakaStart(firstYear, 0, 1), to: dhakaStart(today.y + 1, 0, 1), prevFrom: null };
    }

    const filter = { createdAt: T({ $gte: period.prevFrom ?? period.from, $lt: period.to }) };
    if (kind !== 'all') filter.kind = kind;
    const orders = await Order.find(filter, 'total status kind createdAt');
    const counts = (o) => (basis === 'completed' ? o.status === 'completed' : o.status !== 'cancelled');
    const range = (from, to) => {
      const inRange = orders.filter((o) => o.createdAt >= from && o.createdAt < to);
      const live = inRange.filter(counts);
      const cancelled = inRange.filter((o) => o.status === 'cancelled');
      return {
        revenue: sum(live),
        orders: live.length,
        plan: sum(live.filter((o) => o.kind === 'plan')),
        shop: sum(live.filter((o) => o.kind !== 'plan')),
        cancelled: cancelled.length,
        cancelledAmount: sum(cancelled),
      };
    };

    const rows = buckets.map(([from, to]) => ({ date: from.toISOString(), ...range(from, to) }));
    const totals = range(period.from, period.to);
    // a period still running is compared with the same length of the previous one
    const nowMs = Date.now();
    const partial = period.to.getTime() > nowMs;
    const prevTo = period.prevFrom && (partial ? new Date(Math.min(period.from.getTime(), period.prevFrom.getTime() + (nowMs - period.from.getTime()))) : period.from);
    const previous = period.prevFrom ? range(period.prevFrom, prevTo) : null;
    ok(res, { rows, totals, previous, partial, years });
  })
);
