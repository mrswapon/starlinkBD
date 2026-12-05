// /api/v1/admin/stories — list (incl. drafts), create, update, delete, reorder.
import { Router } from 'express';
import { Story } from './story.model.js';
import { STORY_GRADIENTS } from '../../seed/content.js';
import { catchAsync } from '../../utils/catchAsync.js';
import { ok, created } from '../../utils/ApiResponse.js';
import { audit } from '../../utils/audit.js';
import { text, fieldError, nextSortOrder, moveItem, findOr404 } from '../../utils/content.js';
import { cleanImages, destroyImages, removedImages } from '../../utils/cloudinary.js';

export const storyAdmin = Router();
export const MAX_STORY_IMAGES = 10;

function parse(body) {
  const title = text(body.title, 80);
  if (!title) throw fieldError('Enter a title.', 'title');
  const link = text(body.link, 300);
  if (link && !/^(\/(?!\/)|https:\/\/)/.test(link)) throw fieldError('Links must start with / (a page on this site) or https://', 'link');
  return {
    title,
    titleBn: text(body.titleBn, 80),
    caption: text(body.caption, 300),
    captionBn: text(body.captionBn, 300),
    link,
    images: cleanImages(body.images, 'stories', MAX_STORY_IMAGES),
    status: body.status === 'draft' ? 'draft' : 'published',
  };
}

storyAdmin.get(
  '/',
  catchAsync(async (req, res) => ok(res, (await Story.find().sort({ sortOrder: 1, createdAt: 1 })).map((d) => d.toJSON())))
);

storyAdmin.post(
  '/',
  catchAsync(async (req, res) => {
    const count = await Story.countDocuments();
    // fallback background when a story has no photos (picked automatically)
    const doc = await Story.create({ ...parse(req.body ?? {}), bg: STORY_GRADIENTS[count % STORY_GRADIENTS.length], sortOrder: await nextSortOrder(Story) });
    await audit(req, 'Created story', { entity: 'story', entityId: doc._id, summary: doc.title });
    created(res, doc.toJSON());
  })
);

storyAdmin.put(
  '/:id',
  catchAsync(async (req, res) => {
    const doc = await findOr404(Story, req.params.id);
    const before = doc.images.map((i) => i.toObject());
    const data = parse(req.body ?? {});
    doc.set(data);
    if (!doc.bg) doc.bg = STORY_GRADIENTS[0];
    await doc.save();
    destroyImages(removedImages(before, data.images));
    await audit(req, 'Updated story', { entity: 'story', entityId: doc._id, summary: doc.title });
    ok(res, doc.toJSON());
  })
);

storyAdmin.delete(
  '/:id',
  catchAsync(async (req, res) => {
    const doc = await findOr404(Story, req.params.id);
    await doc.deleteOne();
    destroyImages(doc.images.map((i) => i.publicId));
    await audit(req, 'Deleted story', { entity: 'story', entityId: doc._id, summary: doc.title });
    ok(res, null, 204);
  })
);

storyAdmin.post(
  '/:id/move',
  catchAsync(async (req, res) => {
    const doc = await findOr404(Story, req.params.id);
    if (await moveItem(Story, doc._id, Number(req.body?.dir) === -1 ? -1 : 1)) await audit(req, 'Moved story', { entity: 'story', entityId: doc._id, summary: doc.title });
    ok(res, { moved: true });
  })
);
