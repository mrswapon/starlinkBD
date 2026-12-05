// Website forms that reach the team (backend.md §8.4) + setup price checks.
import mongoose from 'mongoose';
import { SupportRequest } from './supportRequest.model.js';
import { PriceCheck } from './priceCheck.model.js';
import { Pricing } from '../pricing/pricing.model.js';
import { SEED } from '../../seed/content.js';
import { ApiError } from '../../utils/ApiError.js';
import { createAlert } from '../../utils/notify.js';
import { BD_PHONE } from '../../utils/schema.js';

const clean = (v, max = 1000) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const field = (message, name) => ApiError.badRequest(message, { field: name, code: name });

// ── "Talk to our team" ──────────────────────────────────────────────────────
export async function createSupportRequest(body, customer) {
  const name = clean(body.name, 80);
  const phone = clean(body.phone, 20).replace(/[\s-]/g, '');
  const location = clean(body.location, 80);
  if (!name) throw field('Please enter your name.', 'name');
  if (!BD_PHONE.test(phone)) throw field('Enter a valid Bangladeshi number, e.g. 01712 345678.', 'phone');
  if (!location) throw field('Tell us where you need internet.', 'location');
  const doc = await SupportRequest.create({ name, phone, location, plan: clean(body.plan, 60), message: clean(body.message, 1000), customer: customer?._id ?? null });
  await createAlert({ type: 'request', title: doc.name, detail: [doc.location, doc.phone].filter(Boolean).join(' · '), href: `/requests?open=${doc._id}`, entityId: doc._id });
  return doc;
}

// ── setup price (home page → /pricing) ──────────────────────────────────────
async function pricing() {
  const doc = await Pricing.findById('pricing');
  return { ...SEED.pricing, ...(doc ? doc.toObject() : {}) };
}

const insideArea = (p, address) => {
  const text = address.toLowerCase();
  return [p.insideArea, p.insideAreaBn].some((a) => a && text.includes(String(a).trim().toLowerCase()));
};

export async function quote(address) {
  const place = clean(address, 200);
  if (place.length < 3) throw field('Please enter your address.', 'address');
  const p = await pricing();
  const inside = insideArea(p, place);
  const items = [
    { key: 'kit', label: 'Starlink kit (dish, router, cables)', amount: p.kit },
    { key: 'install', label: 'Professional installation', amount: p.installation },
    { key: 'travel', label: 'Travel to your location', amount: inside ? p.travelInside : p.travelOutside },
  ];
  return { address: place, inside, items, total: items.reduce((s, i) => s + i.amount, 0), note: p.note, noteBn: p.noteBn };
}

// Lead for the team. Same customer + same address within 24 h counts once.
export async function recordPriceCheck(customer, address) {
  const q = await quote(address);
  const dayAgo = new Date(Date.now() - 86400000);
  const same = await PriceCheck.findOne({
    customer: customer._id,
    address: new RegExp(`^${q.address.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'),
    createdAt: mongoose.trusted({ $gt: dayAgo }),
  });
  if (same) return { lead: same, created: false };
  const lead = await PriceCheck.create({ address: q.address, customer: customer._id, name: customer.name, email: customer.email, phone: customer.phone ?? '', total: q.total });
  await createAlert({ type: 'priceCheck', title: lead.name, detail: lead.address, href: `/requests?tab=price&open=${lead._id}`, entityId: lead._id });
  return { lead, created: true };
}
