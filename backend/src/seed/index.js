// Fills a new database with the starting content + the first super admin.
//   npm run seed            → adds only what is missing (safe to run again)
//   npm run seed:reset      → deletes and re-creates the CONTENT (categories, products,
//                              plans, stories, settings, pricing). Orders, customers and
//                              admins are never touched.
// Refuses to run when NODE_ENV=production unless you add --force.
// First super admin: SEED_ADMIN_EMAIL + SEED_ADMIN_PASSWORD (+ optional SEED_ADMIN_NAME)
// in backend/.env, created only when there is no admin yet.
import mongoose from 'mongoose';
import argon2 from 'argon2';
import { config } from '../config/env.js';
import * as M from '../models/index.js';
import { SEED } from './content.js';

const args = new Set(process.argv.slice(2));
const RESET = args.has('--reset');
const FORCE = args.has('--force');

const log = (...a) => console.log(...a);
const strip = ({ id: _id, createdAt: _c, updatedAt: _u, ...rest }) => rest;

if (config.isProd && !FORCE) {
  console.error('✖ NODE_ENV=production — the seed does not run in production without --force.');
  process.exit(1);
}

async function seedContent() {
  if (RESET) {
    await Promise.all([M.Category, M.Product, M.Plan, M.Story, M.Settings, M.Pricing].map((Model) => Model.deleteMany({})));
    log('• content cleared (--reset)');
  }

  // categories (client ids like 'c-kits' → MongoDB ids)
  const catIds = new Map();
  if ((await M.Category.countDocuments()) === 0) {
    for (const c of SEED.categories) {
      const doc = await M.Category.create(strip(c));
      catIds.set(c.id, doc._id);
    }
    log(`✔ categories: ${SEED.categories.length}`);
  } else {
    for (const c of await M.Category.find({}, 'slug')) catIds.set(SEED.categories.find((s) => s.slug === c.slug)?.id, c._id);
    log('• categories: already there');
  }

  if ((await M.Product.countDocuments()) === 0) {
    const products = SEED.products.map(({ categoryId, ...p }) => {
      const category = catIds.get(categoryId);
      if (!category) throw new Error(`Product "${p.name}": category ${categoryId} not found`);
      return { ...strip(p), category };
    });
    await M.Product.insertMany(products);
    log(`✔ products: ${products.length}`);
  } else log('• products: already there');

  if ((await M.Plan.countDocuments()) === 0) {
    await M.Plan.insertMany(SEED.plans.map(strip));
    log(`✔ plans: ${SEED.plans.length}`);
  } else log('• plans: already there');

  if ((await M.Story.countDocuments()) === 0) {
    await M.Story.insertMany(SEED.stories.map(strip));
    log(`✔ stories: ${SEED.stories.length}`);
  } else log('• stories: already there');

  if (!(await M.Settings.exists({ _id: 'site' }))) {
    const { updatedAt: _u, ...settings } = SEED.settings;
    await M.Settings.create({ _id: 'site', ...settings });
    log('✔ site settings');
  } else log('• site settings: already there');

  if (!(await M.Pricing.exists({ _id: 'pricing' }))) {
    await M.Pricing.create({ _id: 'pricing', ...SEED.pricing });
    log('✔ setup pricing');
  } else log('• setup pricing: already there');

  if (!(await M.AlertSettings.exists({ _id: 'alerts' }))) {
    await M.AlertSettings.create({ _id: 'alerts', ...SEED.alertSettings });
    log('✔ alert settings (no recipients yet — add them in Admin → Alerts)');
  } else log('• alert settings: already there');
}

async function seedSuperAdmin() {
  if ((await M.Admin.countDocuments()) > 0) {
    log('• admins: already there (the seed never adds more)');
    return;
  }
  const email = (process.env.SEED_ADMIN_EMAIL ?? '').trim().toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD ?? '';
  const name = (process.env.SEED_ADMIN_NAME ?? 'Super Admin').trim();
  if (!email || !password) {
    log('! first super admin NOT created: set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD in backend/.env, then run the seed again');
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('SEED_ADMIN_EMAIL is not a valid email');
  if (password.length < 10 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    throw new Error('SEED_ADMIN_PASSWORD must be at least 10 characters with letters and numbers');
  }
  const passwordHash = await argon2.hash(password, { type: argon2.argon2id });
  await M.Admin.create({ name, email, passwordHash, role: 'super_admin', status: 'active' });
  log(`✔ first super admin: ${email} (you can now remove SEED_ADMIN_PASSWORD from .env)`);
}

async function main() {
  log(`Seeding ${config.mongoUri.startsWith('mongodb+srv://') ? 'MongoDB Atlas' : 'MongoDB'}…`);
  mongoose.set('strictQuery', true);
  await mongoose.connect(config.mongoUri, { ...config.mongoOptions, serverSelectionTimeoutMS: 10_000 });
  log(`  database "${mongoose.connection.name}"`);

  // create the indexes declared in the models (unique emails, slugs, TTLs…)
  for (const Model of Object.values(M)) await Model.syncIndexes();
  log(`✔ indexes ready (${Object.keys(M).length} collections)`);

  await seedContent();
  await seedSuperAdmin();
  log('Done.');
}

main()
  .catch((err) => {
    console.error(`✖ Seed failed: ${err.message}`);
    if (/ECONNREFUSED|ENOTFOUND|querySrv|Server selection timed out/i.test(err.message)) {
      console.error('  → Check MONGO_URI in backend/.env, and on Atlas add your IP under Network Access.');
    }
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
