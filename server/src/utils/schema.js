// Shared Mongoose pieces used by the models (backend.md §5).
import mongoose from 'mongoose';

const { Schema } = mongoose;

// JSON sent to the frontend: `id` instead of `_id`, no `__v`, and never the
// secret fields listed in `hidden` (password hashes, token hashes…).
export function cleanJson(hidden = []) {
  return {
    virtuals: true,
    versionKey: false,
    transform(_doc, ret) {
      ret.id = String(ret._id);
      delete ret._id;
      for (const key of hidden) delete ret[key];
      return ret;
    },
  };
}

// Options every collection uses: createdAt/updatedAt + clean JSON
export const baseOptions = (hidden = []) => ({ timestamps: true, toJSON: cleanJson(hidden), toObject: cleanJson(hidden) });

export const text = (max, extra = {}) => ({ type: String, trim: true, maxlength: max, default: '', ...extra });
export const money = (extra = {}) => ({
  type: Number,
  min: 0,
  max: 100_000_000,
  validate: { validator: (v) => v == null || Number.isInteger(v), message: 'Money must be whole taka (an integer)' },
  ...extra,
});

export const imageSchema = new Schema(
  { url: { type: String, required: true, trim: true }, publicId: text(200), alt: text(160) },
  { _id: false }
);

// Internal notes on orders / requests (admin only)
export const noteSchema = new Schema(
  { text: { type: String, required: true, trim: true, maxlength: 1000 }, by: text(80), at: { type: Date, default: Date.now } },
  { _id: true }
);

export const qaSchema = new Schema({ q: text(200), a: text(1500) }, { _id: false });

export const PUBLISH = ['draft', 'published'];

// Same as the frontend slugify(): "Standard Kit" -> "standard-kit"
export function slugify(value = '') {
  return String(value)
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

export const BD_PHONE = /^(?:\+?880|0)1[3-9]\d{8}$/;
export const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
