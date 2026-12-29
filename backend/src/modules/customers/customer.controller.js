// Admin customer request handlers.
import * as customerService from './customer.service.js';
import { audit } from '../audit/audit.service.js';
import { catchAsync } from '../../utils/catchAsync.js';
import { ok } from '../../utils/ApiResponse.js';

export const list = catchAsync(async (req, res) => ok(res, await customerService.listCustomers()));
export const getOne = catchAsync(async (req, res) => ok(res, await customerService.getCustomerDetail(req.params.id)));

export const setStatus = catchAsync(async (req, res) => {
  const { customer: c, json } = await customerService.setStatus(req.params.id, req.body?.status);
  await audit(req, c.status === 'blocked' ? 'Blocked customer' : 'Unblocked customer', { entity: 'customer', entityId: c._id, summary: c.name });
  ok(res, json);
});
