// Story request handlers.
import * as storyService from './story.service.js';
import { audit } from '../audit/audit.service.js';
import { catchAsync } from '../../utils/catchAsync.js';
import { ok, created } from '../../utils/ApiResponse.js';
import { moveDir } from '../../utils/content.js';

// ── website ──
export const listPublished = catchAsync(async (req, res) => ok(res, await storyService.listPublished()));

// ── admin ──
export const list = catchAsync(async (req, res) => ok(res, await storyService.listAll()));

export const create = catchAsync(async (req, res) => {
  const doc = await storyService.createStory(req.body ?? {});
  await audit(req, 'Created story', { entity: 'story', entityId: doc._id, summary: doc.title });
  created(res, doc.toJSON());
});

export const update = catchAsync(async (req, res) => {
  const doc = await storyService.updateStory(req.params.id, req.body ?? {});
  await audit(req, 'Updated story', { entity: 'story', entityId: doc._id, summary: doc.title });
  ok(res, doc.toJSON());
});

export const remove = catchAsync(async (req, res) => {
  const doc = await storyService.deleteStory(req.params.id);
  await audit(req, 'Deleted story', { entity: 'story', entityId: doc._id, summary: doc.title });
  ok(res, null, 204);
});

export const move = catchAsync(async (req, res) => {
  const { doc, moved } = await storyService.moveStory(req.params.id, moveDir(req.body));
  if (moved) await audit(req, 'Moved story', { entity: 'story', entityId: doc._id, summary: doc.title });
  ok(res, { moved: true });
});
