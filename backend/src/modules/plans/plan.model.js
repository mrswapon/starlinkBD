// Monthly plans. price null = "Contact us" (ctaType 'quote').
import mongoose from 'mongoose';
import { baseOptions, text, money, imageSchema, PUBLISH } from '../../utils/schema.js';

const list = { type: [{ type: String, trim: true, maxlength: 120 }], default: [], validate: [(v) => v.length <= 12, 'At most 12 features'] };

const schema = new mongoose.Schema(
  {
    title: text(60, { required: true }),
    titleBn: text(60),
    description: text(200),
    descriptionBn: text(200),
    price: { ...money(), default: null },
    billingPeriod: { type: String, enum: ['month', 'year'], default: 'month' },
    ctaType: { type: String, enum: ['order', 'quote'], default: 'order' },
    features: list,
    featuresBn: list,
    hardwareUpfront: money({ default: 0 }), // kit price paid when ordering
    kitMonthly: money({ default: 0 }), // monthly kit fee on top of the plan
    images: { type: [imageSchema], default: [], validate: [(v) => v.length <= 1, 'At most 1 image'] }, // one photo, shown on the card's right
    popular: { type: Boolean, default: false },
    status: { type: String, enum: PUBLISH, default: 'published' },
    sortOrder: { type: Number, default: 0 },
  },
  baseOptions()
);

schema.index({ status: 1, sortOrder: 1 });

export const Plan = mongoose.models.Plan ?? mongoose.model('Plan', schema);
