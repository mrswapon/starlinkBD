// Category request handlers.
import * as categoryService from './category.service.js';
import { moveDir } from '../../utils/content.js';
import { audit } from '../audit/audit.service.js';
import { catchAsync } from '../../utils/catchAsync.js';
import { ok, created } from '../../utils/ApiResponse.js';

// website + admin use the same list
export const list = catchAsync(async (req, res) => ok(res, await categoryService.listAll()));

export const create = catchAsync(async (req, res) => {
  const doc = await categoryService.createCategory(req.body ?? {});
  await audit(req, 'Created category', { entity: 'category', entityId: doc._id, summary: doc.name });
  created(res, doc.toJSON());
});

export const update = catchAsync(async (req, res) => {
  const doc = await categoryService.updateCategory(req.params.id, req.body ?? {});
  await audit(req, 'Updated category', { entity: 'category', entityId: doc._id, summary: doc.name });
  ok(res, doc.toJSON());
});

export const remove = catchAsync(async (req, res) => {
  const doc = await categoryService.deleteCategory(req.params.id);
  await audit(req, 'Deleted category', { entity: 'category', entityId: doc._id, summary: doc.name });
  ok(res, null, 204);
});

export const move = catchAsync(async (req, res) => {
  const { doc, moved } = await categoryService.moveCategory(req.params.id, moveDir(req.body));
  if (moved) await audit(req, 'Moved category', { entity: 'category', entityId: doc._id, summary: doc.name });
  ok(res, { moved: true });
});
