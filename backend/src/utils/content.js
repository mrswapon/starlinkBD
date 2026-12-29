// Small helpers shared by the admin content routes (products, categories, plans, stories).
import mongoose from 'mongoose';
import { ApiError } from './ApiError.js';

export const text = (v, max = 1000) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
export const cleanList = (arr, max = 12, itemMax = 120) => (Array.isArray(arr) ? arr.map((v) => text(v, itemMax)).filter(Boolean).slice(0, max) : []);
export const fieldError = (message, field) => ApiError.badRequest(message, { field });

// "12,500" / 12500 → 12500 ; '' → fallback ; anything else → NaN
export function wholeNumber(v, fallback = NaN) {
  if (v === '' || v === null || v === undefined) return fallback;
  const n = Number(String(v).replace(/[,\s]/g, ''));
  return Number.isInteger(n) ? n : NaN;
}

// Reorder buttons send { dir: -1 } (up); anything else moves down
export const moveDir = (body) => (Number(body?.dir) === -1 ? -1 : 1);

// New items go to the end
export async function nextSortOrder(Model) {
  const last = await Model.findOne({}, 'sortOrder').sort({ sortOrder: -1 });
  return (last?.sortOrder ?? 0) + 1;
}

// Swap with the neighbour above (dir -1) or below (dir +1) in the list order
export async function moveItem(Model, id, dir) {
  const items = await Model.find({}, 'sortOrder').sort({ sortOrder: 1, createdAt: 1 });
  const i = items.findIndex((x) => String(x._id) === String(id));
  if (i === -1) throw ApiError.notFound('This item no longer exists. It may have been deleted.');
  const j = i + dir;
  if (j < 0 || j >= items.length) return false;
  // renumber the whole list so equal sortOrders can't get stuck
  const order = items.map((x) => x._id);
  [order[i], order[j]] = [order[j], order[i]];
  await Model.bulkWrite(order.map((_id, k) => ({ updateOne: { filter: { _id }, update: { $set: { sortOrder: k + 1 } } } })));
  return true;
}

export const isId = (v) => mongoose.isValidObjectId(v) && String(new mongoose.Types.ObjectId(v)) === String(v);

export async function findOr404(Model, id, message = 'This item no longer exists. It may have been deleted.') {
  const doc = isId(id) ? await Model.findById(id) : null;
  if (!doc) throw ApiError.notFound(message);
  return doc;
}
