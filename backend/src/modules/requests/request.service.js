// Website forms that reach the team (backend.md §8.4): support requests and
// setup price checks (leads), plus the admin Requests page (status, assignee, notes).
import mongoose from 'mongoose';
import { SupportRequest } from './supportRequest.model.js';
import { PriceCheck } from './priceCheck.model.js';
import { Admin } from '../admins/admin.model.js';
import { quote } from '../pricing/pricing.service.js';
import { STATUSES } from './request.validation.js';
import { ApiError } from '../../utils/ApiError.js';
import { findOr404, isId } from '../../utils/content.js';
import { BD_PHONE } from '../../utils/schema.js';
import { createAlert } from '../../services/notify.js';

const clean = (v, max = 1000) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const field = (message, name) => ApiError.badRequest(message, { field: name, code: name });

// The shape the admin pages use (also on Dashboard and Customer detail)
export const toRequestJson = (doc) => {
  const r = doc.toJSON();
  return {
    ...r,
    customerId: r.customer ? String(r.customer) : null,
    assignedTo: r.assignedTo ? String(r.assignedTo) : null,
    notes: (r.notes ?? []).map((n) => ({ id: String(n._id), text: n.text, by: n.by, at: n.at })),
  };
};

// ── website: "Talk to our team" ──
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

// ── website: price check → lead for the team. Same customer + same address within 24 h counts once.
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

// ── admin: the same three actions for both kinds ──
export const MODELS = { support: SupportRequest, priceCheck: PriceCheck };

export async function listRequests(kind) {
  const docs = await MODELS[kind].find().sort({ createdAt: -1 }).limit(2000);
  return docs.map(toRequestJson);
}

// { status?, assignedTo? } — assignedTo must be an active admin ('' / null = nobody)
export async function updateRequest(kind, id, { status, assignedTo } = {}) {
  const doc = await findOr404(MODELS[kind], id, 'Request not found.');
  if (status !== undefined) {
    if (!STATUSES[kind].includes(status)) throw ApiError.badRequest('Unknown status.', { code: 'BAD_STATUS' });
    doc.status = status;
  }
  if (assignedTo !== undefined) {
    if (assignedTo && !(isId(assignedTo) && (await Admin.exists({ _id: assignedTo, status: 'active' })))) throw ApiError.badRequest('Choose an active admin.', { field: 'assignedTo' });
    doc.assignedTo = assignedTo || null;
  }
  await doc.save();
  return doc;
}

export async function addNote(kind, id, text, adminName) {
  if (!text) throw ApiError.badRequest('Write a note first.', { field: 'note', code: 'note' });
  const doc = await findOr404(MODELS[kind], id, 'Request not found.');
  doc.notes.push({ text, by: adminName, at: new Date() });
  await doc.save();
  return doc;
}
