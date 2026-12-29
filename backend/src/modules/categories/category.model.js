import mongoose from 'mongoose';
import { baseOptions, text } from '../../utils/schema.js';

const schema = new mongoose.Schema(
  {
    name: text(60, { required: true }),
    nameBn: text(60),
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 80 },
    sortOrder: { type: Number, default: 0 },
  },
  baseOptions()
);

schema.index({ sortOrder: 1 });

export const Category = mongoose.models.Category ?? mongoose.model('Category', schema);
