// Support request + price check request handlers.
import * as requestService from './request.service.js';
import { noteText } from './request.validation.js';
import { audit } from '../audit/audit.service.js';
import { catchAsync } from '../../utils/catchAsync.js';
import { ok, created } from '../../utils/ApiResponse.js';

// ── website ──
export const createSupportRequest = catchAsync(async (req, res) => {
  // honeypot filled in → a bot. Pretend it worked.
  if (req.valid.body.website) return created(res, { received: true });
  const doc = await requestService.createSupportRequest(req.valid.body, req.customer);
  created(res, { received: true, id: String(doc._id), request: doc.toJSON() });
});

export const createPriceCheck = catchAsync(async (req, res) => {
  const { lead, created: isNew } = await requestService.recordPriceCheck(req.customer, req.valid.body.address);
  created(res, { created: isNew, lead: lead.toJSON() });
});

// ── admin ── kind: 'support' | 'priceCheck'
export function adminHandlers(kind) {
  const label = kind === 'support' ? 'support' : 'price check';
  return {
    list: catchAsync(async (req, res) => ok(res, await requestService.listRequests(kind))),

    update: catchAsync(async (req, res) => {
      const doc = await requestService.updateRequest(kind, req.params.id, req.body ?? {});
      await audit(req, `Updated ${label} request`, { entity: kind, entityId: doc._id, summary: `${doc.name ?? doc.address} → ${doc.status}` });
      ok(res, requestService.toRequestJson(doc));
    }),

    addNote: catchAsync(async (req, res) => {
      const doc = await requestService.addNote(kind, req.params.id, noteText(req.body), req.admin.name);
      ok(res, requestService.toRequestJson(doc));
    }),
  };
}
