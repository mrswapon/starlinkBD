// Service request handlers.
import * as serviceService from './service.service.js';
import { audit } from '../audit/audit.service.js';
import { catchAsync } from '../../utils/catchAsync.js';
import { ok, created } from '../../utils/ApiResponse.js';
import { moveDir } from '../../utils/content.js';

// ── website ──
export const listPublished = catchAsync(async (req, res) => ok(res, await serviceService.listPublished()));

// ── admin ──
export const list = catchAsync(async (req, res) => ok(res, await serviceService.listAll()));

export const create = catchAsync(async (req, res) => {
  const doc = await serviceService.createService(req.body ?? {});
  await audit(req, 'Created service', { entity: 'service', entityId: doc._id, summary: doc.name });
  created(res, doc.toJSON());
});

export const update = catchAsync(async (req, res) => {
  const doc = await serviceService.updateService(req.params.id, req.body ?? {});
  await audit(req, 'Updated service', { entity: 'service', entityId: doc._id, summary: doc.name });
  ok(res, doc.toJSON());
});

export const remove = catchAsync(async (req, res) => {
  const doc = await serviceService.deleteService(req.params.id);
  await audit(req, 'Deleted service', { entity: 'service', entityId: doc._id, summary: doc.name });
  ok(res, null, 204);
});

export const move = catchAsync(async (req, res) => {
  const { doc, moved } = await serviceService.moveService(req.params.id, moveDir(req.body));
  if (moved) await audit(req, 'Moved service', { entity: 'service', entityId: doc._id, summary: doc.name });
  ok(res, { moved: true });
});
