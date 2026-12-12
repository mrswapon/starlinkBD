// Site settings request handlers.
import * as settingsService from './settings.service.js';
import { audit } from '../audit/audit.service.js';
import { catchAsync } from '../../utils/catchAsync.js';
import { ok } from '../../utils/ApiResponse.js';

// website (the website also has its own fallbacks) + admin form
export const get = catchAsync(async (req, res) => ok(res, await settingsService.getSettings()));

export const save = catchAsync(async (req, res) => {
  const settings = await settingsService.saveSettings(req.body ?? {});
  await audit(req, 'Updated site settings', { entity: 'settings', entityId: 'site', summary: 'Site settings' });
  ok(res, settings);
});
