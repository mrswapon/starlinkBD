// Support request handlers.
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

// ── admin ──
export const list = catchAsync(async (req, res) => ok(res, await requestService.listRequests()));

export const update = catchAsync(async (req, res) => {
  const doc = await requestService.updateRequest(req.params.id, req.body ?? {});
  await audit(req, 'Updated support request', { entity: 'support', entityId: doc._id, summary: `${doc.name} → ${doc.status}` });
  ok(res, requestService.toRequestJson(doc));
});

export const addNote = catchAsync(async (req, res) => {
  const doc = await requestService.addNote(req.params.id, noteText(req.body), req.admin.name);
  ok(res, requestService.toRequestJson(doc));
});
