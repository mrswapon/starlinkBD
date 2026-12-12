// Checks and cleans what the website / admin sends for products.
import { z } from 'zod';
import { Product } from './product.model.js';
import { Category } from '../categories/category.model.js';
import { slugify } from '../../utils/schema.js';
import { text, cleanList, fieldError, wholeNumber, isId } from '../../utils/content.js';
import { cleanImages } from '../../services/cloudinary.js';
import { randomToken } from '../../utils/tokens.js';

// ── website ──
export const slug = z.string().trim().toLowerCase().regex(/^[a-z0-9-]{1,80}$/, 'Invalid slug');

export const productQuery = z
  .object({
    category: slug.optional(),
    featured: z.enum(['true', 'false']).transform((v) => v === 'true').optional(),
    // the cart: up to 50 slugs, comma separated
    slugs: z
      .string()
      .max(4100)
      .transform((v) => [...new Set(v.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean))])
      .pipe(z.array(slug).max(50, 'At most 50 products at once'))
      .optional(),
  })
  .strict();

export const slugParams = z.object({ slug }).strict();

// ── admin form ── (messages match the admin form; the page translates them to Bangla)
export async function parseProductForm(body, existing) {
  const name = text(body.name, 80);
  if (!name) throw fieldError('Enter a product name.', 'name');
  const price = wholeNumber(body.price);
  const stockQty = wholeNumber(body.stockQty);
  if (!Number.isInteger(price) || price < 0) throw fieldError('Enter a price in whole taka.', 'price');
  if (!Number.isInteger(stockQty) || stockQty < 0) throw fieldError('Enter a stock quantity (0 or more).', 'stockQty');
  if (!isId(body.categoryId) || !(await Category.exists({ _id: body.categoryId }))) throw fieldError('Choose a category.', 'categoryId');

  // Bangla-only names give an empty slug → keep the old one or make one
  const productSlug = slugify(text(body.slug, 80) || name) || existing?.slug || `product-${randomToken(4).toLowerCase().replace(/[^a-z0-9]/g, '')}`;
  const clash = await Product.findOne({ slug: productSlug }, '_id');
  if (clash && String(clash._id) !== String(existing?._id)) throw fieldError('Another product already uses this URL. Change it slightly, e.g. add “-2”.', 'slug');

  return {
    name, slug: productSlug, price, stockQty,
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
