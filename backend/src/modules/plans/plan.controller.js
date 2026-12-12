// Plan request handlers.
import * as planService from './plan.service.js';
import { audit } from '../audit/audit.service.js';
import { catchAsync } from '../../utils/catchAsync.js';
import { ok, created } from '../../utils/ApiResponse.js';
import { moveDir } from '../../utils/content.js';

// ── website ──
export const listPublished = catchAsync(async (req, res) => ok(res, await planService.listPublished()));

// ── admin ──
export const list = catchAsync(async (req, res) => ok(res, await planService.listAll()));

export const create = catchAsync(async (req, res) => {
  const doc = await planService.createPlan(req.body ?? {});
  await audit(req, 'Created plan', { entity: 'plan', entityId: doc._id, summary: doc.title });
  created(res, doc.toJSON());
});

export const update = catchAsync(async (req, res) => {
  const doc = await planService.updatePlan(req.params.id, req.body ?? {});
  await audit(req, 'Updated plan', { entity: 'plan', entityId: doc._id, summary: doc.title });
  ok(res, doc.toJSON());
});

export const remove = catchAsync(async (req, res) => {
  const doc = await planService.deletePlan(req.params.id);
  await audit(req, 'Deleted plan', { entity: 'plan', entityId: doc._id, summary: doc.title });
  ok(res, null, 204);
});

export const move = catchAsync(async (req, res) => {
  const { doc, moved } = await planService.movePlan(req.params.id, moveDir(req.body));
  if (moved) await audit(req, 'Moved plan', { entity: 'plan', entityId: doc._id, summary: doc.title });
  ok(res, { moved: true });
});
