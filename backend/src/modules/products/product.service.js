// Product data. The website only ever gets PUBLISHED products (listPublished, getPublishedBySlug).
import mongoose from 'mongoose';
import { Product } from './product.model.js';
import { Category } from '../categories/category.model.js';
import { parseProductForm } from './product.validation.js';
import { ApiError } from '../../utils/ApiError.js';
import { nextSortOrder, findOr404 } from '../../utils/content.js';
import { destroyImages, removedImages } from '../../services/cloudinary.js';

const CATEGORY_FIELDS = 'name nameBn slug sortOrder';

// Shape the frontend already uses: categoryId + category {id, name, nameBn, slug} + inStock.
// stockQty stays (the cart limits quantities with it).
export function toPublicProduct(doc) {
  const p = doc.toJSON();
  const cat = doc.category && typeof doc.category === 'object' && doc.category._id ? doc.category.toJSON() : null;
  return { ...p, categoryId: cat ? cat.id : String(doc.category), category: cat, inStock: doc.stockQty > 0 };
}

export const withCategory = async (doc) => toPublicProduct(await doc.populate('category', CATEGORY_FIELDS));

// ── website ──
// filters: { category (slug), featured (bool), slugs (string[]) }
export async function listPublished({ category, featured, slugs } = {}) {
  const query = { status: 'published' };
  if (featured !== undefined) query.featured = featured;
  // sanitizeFilter blocks $operators from users; mark our own (validated) one as trusted
  if (slugs?.length) query.slug = mongoose.trusted({ $in: slugs });
  if (category) {
    const cat = await Category.findOne({ slug: category }, '_id');
    if (!cat) return [];
    query.category = cat._id;
  }
  const docs = await Product.find(query).sort({ sortOrder: 1, createdAt: 1 }).populate('category', CATEGORY_FIELDS);
  return docs.map(toPublicProduct);
}

export async function getPublishedBySlug(slug) {
  const doc = await Product.findOne({ slug, status: 'published' }).populate('category', CATEGORY_FIELDS);
  if (!doc) throw ApiError.notFound('This product is not available.');
  return toPublicProduct(doc);
}

// ── admin ── (drafts included)
export async function listAll() {
  const docs = await Product.find().sort({ sortOrder: 1, createdAt: 1 }).populate('category', CATEGORY_FIELDS);
  return docs.map(toPublicProduct);
}

export const getById = (id) => findOr404(Product, id, 'Product not found.');

export async function createProduct(body) {
  const data = await parseProductForm(body);
  return Product.create({ ...data, sortOrder: await nextSortOrder(Product) });
}

export async function updateProduct(id, body) {
  const doc = await findOr404(Product, id);
  const before = doc.images.map((i) => i.toObject());
  const data = await parseProductForm(body, doc);
  doc.set(data);
  await doc.save();
  destroyImages(removedImages(before, data.images)); // after the database change
  return doc;
}

export async function deleteProduct(id) {
  const doc = await findOr404(Product, id);
  await doc.deleteOne();
  destroyImages(doc.images.map((i) => i.publicId));
  return doc;
}
