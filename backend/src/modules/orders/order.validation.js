// Checks what the website checkout and the admin Orders page send.
import { z } from 'zod';
import { ApiError } from '../../utils/ApiError.js';
import { EMAIL, BD_PHONE } from '../../utils/schema.js';

const str = (max) => z.string().max(max).optional();
const clean = (v, max = 1000) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

// POST /orders — the website may send extra display fields; only these are used
export const orderBody = z
  .object({
    kind: z.enum(['plan', 'shop', 'service']),
    serviceId: str(40),
    service: str(20),
    planId: str(40),
    cart: z.array(z.object({ slug: z.string().max(80), qty: z.coerce.number().int().min(1).max(10) }).strip()).max(50).optional(),
    contact: z.object({ email: str(120), firstName: str(40), lastName: str(40), phone: str(20) }).strip(),
    address: z.object({ postcode: str(10), line1: str(120), line2: str(120), line3: str(120), city: str(60), district: str(60) }).strip(),
  })
  .strip();

// A checkout problem the customer can fix (field = the form field to highlight)
export const orderError = (message, field) => ApiError.badRequest(message, field ? { field, code: field } : { code: 'ORDER_REJECTED' });

export function parseContactAndAddress(contact = {}, address = {}) {
  const email = clean(contact.email, 120).toLowerCase();
  const name = [clean(contact.firstName, 40), clean(contact.lastName, 40)].filter(Boolean).join(' ');
  const phone = clean(contact.phone, 20).replace(/[\s-]/g, '');
  if (!EMAIL.test(email) || !name || !phone) throw orderError('Please complete your contact information.');
  if (!BD_PHONE.test(phone)) throw orderError('Enter a valid Bangladeshi number, e.g. 01712 345678.', 'phone');
  if (!clean(address.line1) || !clean(address.city) || !clean(address.district)) throw orderError('Please complete your shipping address.');
  const shippingAddress = {
    line1: clean(address.line1, 120), line2: clean(address.line2, 120), line3: clean(address.line3, 120),
    city: clean(address.city, 60), district: clean(address.district, 60), postcode: clean(address.postcode, 10), country: 'Bangladesh',
  };
  return { email, name, phone, shippingAddress };
}

// ── admin ──
// Allowed status moves (same as nextStatuses() on the website)
export const NEXT_STATUS = { pending: ['confirmed', 'cancelled'], confirmed: ['completed', 'cancelled'], completed: [], cancelled: [] };

// { status, reason? } — the reason is kept only when cancelling
export function parseStatusChange(body) {
  const status = String(body?.status ?? '');
  return { status, reason: status === 'cancelled' ? clean(body?.reason, 300) : '' };
}

export const noteText = (body) => clean(body?.text, 1000);
