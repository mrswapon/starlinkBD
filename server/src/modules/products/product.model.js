// Shop products. Price is whole taka (integer). `inStock` is computed, not stored.
import mongoose from 'mongoose';
import { baseOptions, text, money, imageSchema, PUBLISH } from '../../utils/schema.js';

const list = (max) => ({ type: [{ type: String, trim: true, maxlength: 120 }], default: [], validate: [(v) => v.length <= max, `At most ${max} items`] });

const schema = new mongoose.Schema(
  {
    name: text(80, { required: true }),
    nameBn: text(80),
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 80 },
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true },
    description: text(300),
    descriptionBn: text(300),
    highlights: list(12),
    highlightsBn: list(12),
    price: money({ required: true }),
    stockQty: { type: Number, min: 0, default: 0, validate: { validator: Number.isInteger, message: 'Stock must be a whole number' } },
    featured: { type: Boolean, default: false },
    images: { type: [imageSchema], default: [], validate: [(v) => v.length <= 8, 'At most 8 images'] },
    status: { type: String, enum: PUBLISH, default: 'draft' },
    sortOrder: { type: Number, default: 0 },
  },
  baseOptions()
);

schema.virtual('inStock').get(function inStock() {
  return this.stockQty > 0;
});

schema.index({ status: 1, sortOrder: 1 });
schema.index({ category: 1 });

export const Product = mongoose.models.Product ?? mongoose.model('Product', schema);
