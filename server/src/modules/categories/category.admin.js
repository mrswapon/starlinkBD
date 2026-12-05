// /api/v1/admin/categories — create, rename, delete (blocked while used), reorder.
import { Router } from 'express';
import { Category } from './category.model.js';
import { Product } from '../products/product.model.js';
import { catchAsync } from '../../utils/catchAsync.js';
import { ok, created } from '../../utils/ApiResponse.js';
import { audit } from '../../utils/audit.js';
import { ApiError } from '../../utils/ApiError.js';
import { slugify } from '../../utils/schema.js';
import { text, fieldError, nextSortOrder, moveItem, findOr404 } from '../../utils/content.js';

export const categoryAdmin = Router();

async function parse(body, existing) {
  const name = text(body.name, 60);
  const slug = slugify(name);
  if (!name || !slug) throw fieldError('Enter a category name.', 'name');
  const clash = await Category.findOne({ slug }, '_id');
  if (clash && String(clash._id) !== String(existing?._id)) throw fieldError('A category with this name already exists.', 'name');
  return { name, slug, ...(body.nameBn !== undefined ? { nameBn: text(body.nameBn, 60) } : {}) };
}

categoryAdmin.get(
  '/',
  catchAsync(async (req, res) => ok(res, (await Category.find().sort({ sortOrder: 1, createdAt: 1 })).map((d) => d.toJSON())))
);

categoryAdmin.post(
  '/',
  catchAsync(async (req, res) => {
    const doc = await Category.create({ ...(await parse(req.body ?? {})), sortOrder: await nextSortOrder(Category) });
    await audit(req, 'Created category', { entity: 'category', entityId: doc._id, summary: doc.name });
    created(res, doc.toJSON());
  })
);

categoryAdmin.put(
  '/:id',
  catchAsync(async (req, res) => {
    const doc = await findOr404(Category, req.params.id);
    doc.set(await parse(req.body ?? {}, doc));
    await doc.save();
    await audit(req, 'Updated category', { entity: 'category', entityId: doc._id, summary: doc.name });
    ok(res, doc.toJSON());
  })
);

categoryAdmin.delete(
  '/:id',
  catchAsync(async (req, res) => {
    const doc = await findOr404(Category, req.params.id);
    const used = await Product.countDocuments({ category: doc._id });
    if (used) throw ApiError.conflict(`This category is used by ${used} product${used > 1 ? 's' : ''}. Move them to another category first.`, { code: 'IN_USE' });
    await doc.deleteOne();
    await audit(req, 'Deleted category', { entity: 'category', entityId: doc._id, summary: doc.name });
    ok(res, null, 204);
  })
);

categoryAdmin.post(
  '/:id/move',
  catchAsync(async (req, res) => {
    const dir = Number(req.body?.dir) === -1 ? -1 : 1;
    const doc = await findOr404(Category, req.params.id);
    if (await moveItem(Category, doc._id, dir)) await audit(req, 'Moved category', { entity: 'category', entityId: doc._id, summary: doc.name });
    ok(res, { moved: true });
  })
);
