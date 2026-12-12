// Setup price (kit + installation + travel) shown on the website /pricing page.
// One document (_id 'pricing'); not saved yet → the seed amounts.
import { Pricing } from './pricing.model.js';
import { parsePricingForm } from './pricing.validation.js';
import { SEED } from '../../seed/content.js';
import { ApiError } from '../../utils/ApiError.js';

const clean = (v, max = 1000) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

export async function getPricing() {
  const { id: _id, createdAt: _c, ...p } = (await Pricing.findById('pricing'))?.toJSON() ?? {};
  return { ...SEED.pricing, ...p };
}

export async function savePricing(body) {
  const next = parsePricingForm(body);
  const doc = (await Pricing.findById('pricing')) ?? new Pricing({ _id: 'pricing' });
  doc.set(next);
  await doc.save();
  const { id: _id, createdAt: _c, ...p } = doc.toJSON();
  return { ...SEED.pricing, ...p };
}

// Is the address inside the cheaper travel area (e.g. "Dhaka")?
const insideArea = (p, address) => {
  const t = address.toLowerCase();
  return [p.insideArea, p.insideAreaBn].some((a) => a && t.includes(String(a).trim().toLowerCase()));
};

// The price breakdown for one address (home page → /pricing)
export async function quote(address) {
  const place = clean(address, 200);
  if (place.length < 3) throw ApiError.badRequest('Please enter your address.', { field: 'address', code: 'address' });
  const doc = await Pricing.findById('pricing');
  const p = { ...SEED.pricing, ...(doc ? doc.toObject() : {}) };
  const inside = insideArea(p, place);
  const items = [
    { key: 'kit', label: 'Starlink kit (dish, router, cables)', amount: p.kit },
    { key: 'install', label: 'Professional installation', amount: p.installation },
    { key: 'travel', label: 'Travel to your location', amount: inside ? p.travelInside : p.travelOutside },
  ];
  return { address: place, inside, items, total: items.reduce((s, i) => s + i.amount, 0), note: p.note, noteBn: p.noteBn };
}
