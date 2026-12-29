// Services the team sells (e.g. "Instant Starlink Setup"): name, price, one photo.
// Shown on the website home page; customers can order them.
import mongoose from 'mongoose';
import { baseOptions, text, money, imageSchema, PUBLISH } from '../../utils/schema.js';

const schema = new mongoose.Schema(
  {
    name: text(80, { required: true }),
    nameBn: text(80),
    description: text(100),
    descriptionBn: text(100),
    price: money({ required: true }),
    images: { type: [imageSchema], default: [], validate: [(v) => v.length <= 1, 'At most 1 image'] },
    status: { type: String, enum: PUBLISH, default: 'published' },
    sortOrder: { type: Number, default: 0 },
  },
  baseOptions()
);

schema.index({ status: 1, sortOrder: 1 });

export const Service = mongoose.models.Service ?? mongoose.model('Service', schema);
