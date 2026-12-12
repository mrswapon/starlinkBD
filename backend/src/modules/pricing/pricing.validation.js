// Checks and cleans the admin setup-price form + the website address check.
import { z } from 'zod';
import { fieldError, text, wholeNumber } from '../../utils/content.js';

export const AMOUNTS = ['kit', 'installation', 'travelInside', 'travelOutside'];

export function parsePricingForm(body) {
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
  return next;
}

// GET /pricing/quote?address=
export const quoteQuery = z.object({ address: z.string().max(300) }).strict();
