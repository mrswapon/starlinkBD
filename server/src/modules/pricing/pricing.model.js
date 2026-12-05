// Setup price shown on the website /pricing page — ONE document (_id 'pricing').
// Travel: travelInside when the address mentions insideArea / insideAreaBn, else travelOutside.
import mongoose from 'mongoose';
import { cleanJson, money, text } from '../../utils/schema.js';

const schema = new mongoose.Schema(
  {
    _id: { type: String, default: 'pricing' },
    kit: money({ default: 0 }),
    installation: money({ default: 0 }),
    travelInside: money({ default: 0 }),
    travelOutside: money({ default: 0 }),
    insideArea: text(40, { required: true }),
    insideAreaBn: text(40),
    note: text(240),
    noteBn: text(240),
  },
  { timestamps: true, toJSON: cleanJson(), toObject: cleanJson() }
);

export const Pricing = mongoose.models.Pricing ?? mongoose.model('Pricing', schema, 'pricing');
