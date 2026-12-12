// "Talk to our team" form on the website (Admin → Requests → Support).
import mongoose from 'mongoose';
import { baseOptions, text, noteSchema } from '../../utils/schema.js';

const schema = new mongoose.Schema(
  {
    name: text(80, { required: true }),
    phone: text(20, { required: true }),
    location: text(80, { required: true }),
    plan: text(60),
    message: text(1000),
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', default: null },
    status: { type: String, enum: ['new', 'in_progress', 'resolved'], default: 'new' },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin', default: null },
    notes: { type: [noteSchema], default: [] },
  },
  baseOptions()
);

schema.index({ status: 1, createdAt: -1 });

export const SupportRequest = mongoose.models.SupportRequest ?? mongoose.model('SupportRequest', schema);
