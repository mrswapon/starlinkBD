// /api/v1/admin/pricing — the setup price shown on the website /pricing page.
import { Router } from 'express';
import { Pricing } from './pricing.model.js';
import { SEED } from '../../seed/content.js';
import { catchAsync } from '../../utils/catchAsync.js';
import { ok } from '../../utils/ApiResponse.js';
import { audit } from '../../utils/audit.js';
import { fieldError, text, wholeNumber } from '../../utils/content.js';

export const pricingAdmin = Router();
const AMOUNTS = ['kit', 'installation', 'travelInside', 'travelOutside'];

const json = (doc) => {
  const { id: _id, createdAt: _c, ...p } = doc ? doc.toJSON() : {};
  return { ...SEED.pricing, ...p };
};

pricingAdmin.get('/', catchAsync(async (req, res) => ok(res, json(await Pricing.findById('pricing')))));

pricingAdmin.put(
  '/',
  catchAsync(async (req, res) => {
    const body = req.body ?? {};
    const next = {};
    for (const key of AMOUNTS) {
      const n = wholeNumber(body[key]);
      if (!Number.isInteger(n) || n < 0 || n > 10_000_000) throw fieldError('Enter an amount from 0 to 1,00,00,000.', key);
      next[key] = n;
    }
    next.insideArea = text(body.insideArea, 40);
    next.insideAreaBn = text(body.insideAreaBn, 40);
    if (!next.insideArea) throw fieldError('Enter the area name, e.g. Dhaka.', 'insideArea');
    next.note = text(body.note, 240);
    next.noteBn = text(body.noteBn, 240);
    const doc = (await Pricing.findById('pricing')) ?? new Pricing({ _id: 'pricing' });
    doc.set(next);
    await doc.save();
    await audit(req, 'Updated setup pricing', { entity: 'pricing', entityId: 'pricing', summary: `Kit ${next.kit} · Installation ${next.installation}` });
    ok(res, json(doc));
  })
);
