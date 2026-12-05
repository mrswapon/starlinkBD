// Public product reads (Step 4). Only PUBLISHED products ever leave this file.
import mongoose from 'mongoose';
import { Product } from './product.model.js';
import { Category } from '../categories/category.model.js';
import { ApiError } from '../../utils/ApiError.js';

const CATEGORY_FIELDS = 'name nameBn slug sortOrder';

// Shape the frontend already uses: categoryId + category {id, name, nameBn, slug} + inStock.
// stockQty stays (the cart limits quantities with it).
export function toPublicProduct(doc) {
  const p = doc.toJSON();
  const cat = doc.category && typeof doc.category === 'object' && doc.category._id ? doc.category.toJSON() : null;
  return { ...p, categoryId: cat ? cat.id : String(doc.category), category: cat, inStock: doc.stockQty > 0 };
}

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
