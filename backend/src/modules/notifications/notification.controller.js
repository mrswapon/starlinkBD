// Notification request handlers.
import * as notificationService from './notification.service.js';
import { catchAsync } from '../../utils/catchAsync.js';
import { ok } from '../../utils/ApiResponse.js';

export const list = catchAsync(async (req, res) => ok(res, await notificationService.listForCustomer(req.customer._id)));

export const markAllRead = catchAsync(async (req, res) => {
  await notificationService.markAllRead(req.customer._id);
  ok(res, null, 204);
});
