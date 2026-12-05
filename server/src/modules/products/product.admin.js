// /api/v1/admin/products — list (incl. drafts), read, create, update, delete.
// Messages match the admin form (they are translated to Bangla on the page).
import { Router } from 'express';
import { Product } from './product.model.js';
import { Category } from '../categories/category.model.js';
import { toPublicProduct } from './product.service.js';
import { catchAsync } from '../../utils/catchAsync.js';
import { ok, created } from '../../utils/ApiResponse.js';
import { audit } from '../../utils/audit.js';
import { slugify } from '../../utils/schema.js';
import { text, cleanList, fieldError, wholeNumber, nextSortOrder, findOr404, isId } from '../../utils/content.js';
import { cleanImages, destroyImages, removedImages } from '../../utils/cloudinary.js';
import { randomToken } from '../../utils/tokens.js';

export const productAdmin = Router();
const CATEGORY_FIELDS = 'name nameBn slug sortOrder';

async function parse(body, existing) {
  const name = text(body.name, 80);
  if (!name) throw fieldError('Enter a product name.', 'name');
  const price = wholeNumber(body.price);
  const stockQty = wholeNumber(body.stockQty);
  if (!Number.isInteger(price) || price < 0) throw fieldError('Enter a price in whole taka.', 'price');
  if (!Number.isInteger(stockQty) || stockQty < 0) throw fieldError('Enter a stock quantity (0 or more).', 'stockQty');
  if (!isId(body.categoryId) || !(await Category.exists({ _id: body.categoryId }))) throw fieldError('Choose a category.', 'categoryId');

  // Bangla-only names give an empty slug → keep the old one or make one
  let slug = slugify(text(body.slug, 80) || name) || existing?.slug || `product-${randomToken(4).toLowerCase().replace(/[^a-z0-9]/g, '')}`;
  const clash = await Product.findOne({ slug }, '_id');
  if (clash && String(clash._id) !== String(existing?._id)) throw fieldError('Another product already uses this URL. Change it slightly, e.g. add “-2”.', 'slug');

  return {
    name, slug, price, stockQty,
    category: body.categoryId,
    description: text(body.description, 300),
    descriptionBn: text(body.descriptionBn, 300),
    nameBn: text(body.nameBn, 80),
    highlights: cleanList(body.highlights),
    highlightsBn: cleanList(body.highlightsBn),
    featured: !!body.featured,
    status: body.status === 'draft' ? 'draft' : 'published',
    images: cleanImages(body.images, 'products', 8),
  };
}

const withCategory = async (doc) => toPublicProduct(await doc.populate('category', CATEGORY_FIELDS));

productAdmin.get(
  '/',
  catchAsync(async (req, res) => {
    const docs = await Product.find().sort({ sortOrder: 1, createdAt: 1 }).populate('category', CATEGORY_FIELDS);
    ok(res, docs.map(toPublicProduct));
  })
);

productAdmin.get(
  '/:id',
  catchAsync(async (req, res) => ok(res, await withCategory(await findOr404(Product, req.params.id, 'Product not found.'))))
);

productAdmin.post(
  '/',
  catchAsync(async (req, res) => {
    const data = await parse(req.body ?? {});
    const doc = await Product.create({ ...data, sortOrder: await nextSortOrder(Product) });
    await audit(req, 'Created product', { entity: 'product', entityId: doc._id, summary: doc.name });
    created(res, await withCategory(doc));
  })
);

productAdmin.put(
  '/:id',
  catchAsync(async (req, res) => {
    const doc = await findOr404(Product, req.params.id);
    const before = doc.images.map((i) => i.toObject());
    const data = await parse(req.body ?? {}, doc);
    doc.set(data);
    await doc.save();
    destroyImages(removedImages(before, data.images)); // after the database change
    await audit(req, 'Updated product', { entity: 'product', entityId: doc._id, summary: doc.name });
    ok(res, await withCategory(doc));
  })
);

productAdmin.delete(
  '/:id',
  catchAsync(async (req, res) => {
    const doc = await findOr404(Product, req.params.id);
    await doc.deleteOne();
    destroyImages(doc.images.map((i) => i.publicId));
    await audit(req, 'Deleted product', { entity: 'product', entityId: doc._id, summary: doc.name });
    ok(res, null, 204);
  })
);
