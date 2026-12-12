// Home page address → price: each check by a signed-in customer is a sales lead
// (Admin → Requests → Price checks). Same customer + address within 24 h counts once.
import mongoose from 'mongoose';
import { baseOptions, text, money, noteSchema } from '../../utils/schema.js';

const schema = new mongoose.Schema(
  {
    address: text(200, { required: true }),
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true },
    name: text(80),
    email: { type: String, lowercase: true, trim: true, default: '' },
    phone: text(20),
    total: money({ default: null }), // price the customer saw
    status: { type: String, enum: ['new', 'contacted', 'closed'], default: 'new' },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin', default: null },
    notes: { type: [noteSchema], default: [] },
  },
  baseOptions()
);

schema.index({ status: 1, createdAt: -1 });
schema.index({ customer: 1, address: 1, createdAt: -1 }); // 24 h duplicate check

export const PriceCheck = mongoose.models.PriceCheck ?? mongoose.model('PriceCheck', schema);
