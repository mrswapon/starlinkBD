// Admin alert request handlers.
import * as alertService from './alert.service.js';
import { audit } from '../audit/audit.service.js';
import { catchAsync } from '../../utils/catchAsync.js';
import { ok } from '../../utils/ApiResponse.js';

// { items, seenAt } — seenAt = when this admin last opened the bell
export const list = catchAsync(async (req, res) => ok(res, { items: await alertService.listAlerts(req.valid.query.limit), seenAt: req.admin.alertsSeenAt }));

export const markSeen = catchAsync(async (req, res) => ok(res, { seenAt: await alertService.markSeen(req.admin._id) }));

export const getSettings = catchAsync(async (req, res) => ok(res, await alertService.getSettings()));

export const saveSettings = catchAsync(async (req, res) => {
  const settings = await alertService.saveSettings(req.body ?? {});
  await audit(req, 'Updated alert settings', { entity: 'alerts', entityId: 'alerts', summary: `${settings.emails.length} email · ${settings.phones.length} SMS` });
  ok(res, settings);
});
