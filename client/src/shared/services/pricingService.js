'use client';

// ─────────────────────────────────────────────────────────────────────────────
// Setup price for the customer's address (home page → /pricing).
// Prices are set in Admin → Setup pricing. Every price check is saved as a
// sales lead (Admin → Requests → Price checks) and raises an admin alert.
// Phase 4: GET /api/v1/pricing/quote?address=… and POST /api/v1/price-checks
// (the server works out the price and records the lead — never the browser).
// ─────────────────────────────────────────────────────────────────────────────

import { useMemo } from 'react';
import { commit, readDb } from './demoDb';
import { useDb } from './contentService';
import { pushAlert } from './alertService';
import { SEED } from '@/shared/data/seed';

// Link to the pricing page for an address
export const pricingHref = (address) => `/pricing?address=${encodeURIComponent(String(address).trim())}`;

const now = () => new Date().toISOString();
const newId = (p) => `${p}-${crypto.randomUUID().slice(0, 8)}`;
const withDefaults = (p) => ({ ...SEED.pricing, ...p });

export function usePricing() {
  const { db, ready } = useDb();
  return { pricing: useMemo(() => withDefaults(db.pricing), [db.pricing]), ready };
}

// Is the address inside the main area (e.g. "Dhaka" / "ঢাকা")?
export function isInsideArea(pricing, address) {
  const text = String(address).toLowerCase();
  return [pricing.insideArea, pricing.insideAreaBn].some((a) => a && text.includes(a.trim().toLowerCase()));
}

// The price list for an address with the given prices (pure — also used by the admin preview)
export function quoteFor(pricing, address) {
  const inside = isInsideArea(pricing, address);
  const items = [
    { key: 'kit', label: 'Starlink kit (dish, router, cables)', amount: pricing.kit },
    { key: 'install', label: 'Professional installation', amount: pricing.installation },
    { key: 'travel', label: 'Travel to your location', amount: inside ? pricing.travelInside : pricing.travelOutside },
  ];
  return { inside, items, total: items.reduce((sum, i) => sum + i.amount, 0) };
}

export async function getSetupQuote(address) {
  const place = String(address ?? '').trim().slice(0, 200);
  if (place.length < 3) throw new Error('ADDRESS_REQUIRED');
  await new Promise((r) => setTimeout(r, 250));
  return { address: place, ...quoteFor(withDefaults(readDb().pricing), place) };
}

// Save the price check as a lead. The same customer + address within 24 h counts once
// (so reloading the page doesn't create duplicates).
export function recordPriceCheck({ address, customer, total }) {
  const place = String(address ?? '').trim().slice(0, 200);
  if (place.length < 3 || !customer?.email) return;
  const email = customer.email.trim().toLowerCase();
  const db = readDb();
  const dayAgo = Date.now() - 86400000;
  const dup = (db.priceChecks ?? []).some(
    (p) => p.email === email && p.address.toLowerCase() === place.toLowerCase() && new Date(p.createdAt).getTime() > dayAgo
  );
  if (dup) return;
  try {
    commit((d) => {
      const c = d.customers.find((x) => x.email === email);
      const lead = {
        id: newId('pc'),
        address: place,
        customerId: c?.id ?? null,
        name: c?.name || customer.name || email.split('@')[0],
        email,
        phone: c?.phone || customer.phone || '',
        total,
        status: 'new',
        assignedTo: null,
        notes: [],
        createdAt: now(),
      };
      d.priceChecks = [lead, ...(d.priceChecks ?? [])].slice(0, 2000);
      pushAlert(d, { type: 'priceCheck', title: lead.name, detail: place, href: `/requests?tab=price&open=${lead.id}` });
    });
  } catch {
    // never block the customer from seeing the price
  }
}

// ── admin: Setup pricing ─────────────────────────────────────────────────────
const MAX = 10000000;
const amount = (v) => Math.round(Number(String(v).replace(/[,\s]/g, '')));

function fail(message, field) {
  const e = new Error(message);
  e.field = field;
  return e;
}

export async function savePricing(input) {
  await new Promise((r) => setTimeout(r, 300));
  const next = {};
  for (const key of ['kit', 'installation', 'travelInside', 'travelOutside']) {
    const n = amount(input[key]);
    if (!Number.isFinite(n) || n < 0 || n > MAX) throw fail('Enter an amount from 0 to 1,00,00,000.', key);
    next[key] = n;
  }
  next.insideArea = String(input.insideArea ?? '').trim().slice(0, 40);
  next.insideAreaBn = String(input.insideAreaBn ?? '').trim().slice(0, 40);
  if (!next.insideArea) throw fail('Enter the area name, e.g. Dhaka.', 'insideArea');
  next.note = String(input.note ?? '').trim().slice(0, 240);
  next.noteBn = String(input.noteBn ?? '').trim().slice(0, 240);

  commit((db) => {
    db.pricing = { ...withDefaults(db.pricing), ...next, updatedAt: now() };
    let actor = 'System';
    try {
      actor = JSON.parse(localStorage.getItem('sb_admin_session'))?.name ?? actor;
    } catch {}
    db.auditLogs.unshift({ id: newId('l'), actor, action: 'Updated setup pricing', target: `Kit ${next.kit} · Installation ${next.installation}`, at: now() });
    db.auditLogs = db.auditLogs.slice(0, 300);
  });
}
