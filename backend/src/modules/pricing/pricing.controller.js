// Setup price request handlers.
import * as pricingService from './pricing.service.js';
import { audit } from '../audit/audit.service.js';
import { catchAsync } from '../../utils/catchAsync.js';
import { ok } from '../../utils/ApiResponse.js';

// ── website ──
export const quote = catchAsync(async (req, res) => ok(res, await pricingService.quote(req.valid.query.address)));

// ── admin ──
export const get = catchAsync(async (req, res) => ok(res, await pricingService.getPricing()));

export const save = catchAsync(async (req, res) => {
  const pricing = await pricingService.savePricing(req.body ?? {});
  await audit(req, 'Updated setup pricing', { entity: 'pricing', entityId: 'pricing', summary: `Kit ${pricing.kit} · Installation ${pricing.installation}` });
  ok(res, pricing);
});
