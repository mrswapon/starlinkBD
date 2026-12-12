'use client';

// ─────────────────────────────────────────────────────────────────────────────
// Setup price for the customer's address (home page → /pricing).
//   website: GET /pricing/quote?address=… · POST /price-checks (saves the lead + alert)
//   admin:   GET / PUT /admin/pricing (Admin → Setup pricing)
// The server works out every price; quoteFor() is only for the admin preview.
// ─────────────────────────────────────────────────────────────────────────────

import useSWR, { mutate } from 'swr';
import { api, fetcher } from '@/shared/lib/api';
import { SEED } from '@/shared/data/seed';

// Link to the pricing page for an address
export const pricingHref = (address) => `/pricing?address=${encodeURIComponent(String(address).trim())}`;

// Admin → Setup pricing
export function usePricing() {
  const { data } = useSWR('/admin/pricing', fetcher);
  return { pricing: data ?? SEED.pricing, ready: data !== undefined };
}

export async function savePricing(input) {
  const saved = await api('/admin/pricing', { method: 'PUT', body: input });
  await mutate('/admin/pricing', saved, { revalidate: false });
  return saved;
}

// Is the address inside the main area (e.g. "Dhaka" / "ঢাকা")? — same rule as the server
export function isInsideArea(pricing, address) {
  const text = String(address).toLowerCase();
  return [pricing.insideArea, pricing.insideAreaBn].some((a) => a && text.includes(a.trim().toLowerCase()));
}

// The price list for an address with the given prices (admin preview)
export function quoteFor(pricing, address) {
  const inside = isInsideArea(pricing, address);
  const items = [
    { key: 'kit', label: 'Starlink kit (dish, router, cables)', amount: pricing.kit },
    { key: 'install', label: 'Professional installation', amount: pricing.installation },
    { key: 'travel', label: 'Travel to your location', amount: inside ? pricing.travelInside : pricing.travelOutside },
  ];
  return { inside, items, total: items.reduce((sum, i) => sum + i.amount, 0) };
}

// Website: the price for an address (signed-in customers) → { address, items, total, note, noteBn }
export async function getSetupQuote(address) {
  const place = String(address ?? '').trim().slice(0, 200);
  if (place.length < 3) throw new Error('ADDRESS_REQUIRED');
  return api(`/pricing/quote?address=${encodeURIComponent(place)}`);
}

// Website: save the lead for the team (once per address per day). Never blocks the page.
export async function recordPriceCheck({ address }) {
  await api('/price-checks', { method: 'POST', body: { address } }).catch(() => {});
}
