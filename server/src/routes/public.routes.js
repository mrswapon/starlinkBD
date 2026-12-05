// Public content for the website (backend.md Step 4, §7.1). No sign-in needed.
// Published items only; both English and *Bn (Bangla) fields are returned —
// the website picks the language itself (localize()).
//
//   GET /categories
//   GET /products?category=<slug>&featured=true&slugs=a,b,c
//   GET /products/:slug
//   GET /plans
//   GET /stories
//   GET /settings/public
import { Router } from 'express';
import { z } from 'zod';
import { validate } from '../middlewares/validate.js';
import { catchAsync } from '../utils/catchAsync.js';
import { ok } from '../utils/ApiResponse.js';
import { Category } from '../modules/categories/category.model.js';
import { Plan } from '../modules/plans/plan.model.js';
import { Story } from '../modules/stories/story.model.js';
import { Settings } from '../modules/settings/settings.model.js';
import { listPublished, getPublishedBySlug } from '../modules/products/product.service.js';

export const publicRouter = Router();

const slug = z.string().trim().toLowerCase().regex(/^[a-z0-9-]{1,80}$/, 'Invalid slug');

const productQuery = z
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

publicRouter.get(
  '/categories',
  catchAsync(async (req, res) => {
    const docs = await Category.find().sort({ sortOrder: 1, createdAt: 1 });
    ok(res, docs.map((d) => d.toJSON()));
  })
);

publicRouter.get(
  '/products',
  validate({ query: productQuery }),
  catchAsync(async (req, res) => ok(res, await listPublished(req.valid.query)))
);

publicRouter.get(
  '/products/:slug',
  validate({ params: z.object({ slug }).strict() }),
  catchAsync(async (req, res) => ok(res, await getPublishedBySlug(req.valid.params.slug)))
);

publicRouter.get(
  '/plans',
  catchAsync(async (req, res) => {
    const docs = await Plan.find({ status: 'published' }).sort({ sortOrder: 1, createdAt: 1 });
    ok(res, docs.map((d) => d.toJSON()));
  })
);

publicRouter.get(
  '/stories',
  catchAsync(async (req, res) => {
    const docs = await Story.find({ status: 'published' }).sort({ sortOrder: 1, createdAt: 1 });
    ok(res, docs.map((d) => d.toJSON()));
  })
);

publicRouter.get(
  '/settings/public',
  catchAsync(async (req, res) => {
    // not seeded yet → the defaults from the model (the website also has its own fallbacks)
    const doc = (await Settings.findById('site')) ?? new Settings();
    const { id: _id, createdAt: _c, ...settings } = doc.toJSON();
    ok(res, settings);
  })
);
