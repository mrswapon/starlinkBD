// Order request handlers.
import * as orderService from './order.service.js';
import { parseStatusChange, noteText } from './order.validation.js';
import { audit } from '../audit/audit.service.js';
import { catchAsync } from '../../utils/catchAsync.js';
import { ok, created } from '../../utils/ApiResponse.js';

// ── website (signed-in customer) ──
export const place = catchAsync(async (req, res) => {
  const order = await orderService.placeOrder(req.customer, req.valid.body);
  created(res, { orderNo: order.orderNo, total: order.total, order: orderService.toCustomerOrder(order) });
});

export const myOrders = catchAsync(async (req, res) => ok(res, await orderService.myOrders(req.customer._id)));
export const myOrder = catchAsync(async (req, res) => ok(res, await orderService.myOrder(req.customer._id, req.params.id)));

// ── admin ──
export const list = catchAsync(async (req, res) => ok(res, await orderService.listAll()));
export const getOne = catchAsync(async (req, res) => ok(res, orderService.toAdminOrder(await orderService.getById(req.params.id))));

export const changeStatus = catchAsync(async (req, res) => {
  const { status, reason } = parseStatusChange(req.body);
  const order = await orderService.changeStatus(req.params.id, { status, reason, by: req.admin.name });
  await audit(req, 'Updated order status', { entity: 'order', entityId: order._id, summary: `${order.orderNo} → ${status}` });
  ok(res, orderService.toAdminOrder(order));
});

export const addNote = catchAsync(async (req, res) => {
  const order = await orderService.addNote(req.params.id, noteText(req.body), req.admin.name);
  ok(res, orderService.toAdminOrder(order));
});
