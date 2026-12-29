// Orders from the website (plan from the Start flow, the shop cart, or a service).
// Items and prices are SNAPSHOTS taken by the server when the order is placed.
// Orders are handled by phone: pending → confirmed → completed, or cancelled (+ reason).
import mongoose from 'mongoose';
import { baseOptions, text, money, noteSchema } from '../../utils/schema.js';

export const ORDER_STATUSES = ['pending', 'confirmed', 'completed', 'cancelled'];

const itemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', default: null }, // null for a plan kit line
    slug: text(80),
    name: text(120, { required: true }),
    price: money({ required: true }),
    qty: { type: Number, min: 1, max: 10, required: true },
  },
  { _id: false }
);

const addressSchema = new mongoose.Schema(
  { line1: text(120), line2: text(120), line3: text(120), city: text(60), district: text(60), postcode: text(10), country: text(40, { default: 'Bangladesh' }) },
  { _id: false }
);

const historySchema = new mongoose.Schema(
  { status: { type: String, enum: ORDER_STATUSES, required: true }, at: { type: Date, default: Date.now }, by: text(80), note: text(300) },
  { _id: false }
);

const schema = new mongoose.Schema(
  {
    orderNo: { type: String, required: true, unique: true }, // SB-1001…
    kind: { type: String, enum: ['plan', 'shop', 'service'], required: true },
    service: text(20), // 'home' | 'anywhere' for plan orders
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true },
    customerName: text(80, { required: true }),
    email: { type: String, required: true, lowercase: true, trim: true },
    phone: text(20, { required: true }),
    shippingAddress: { type: addressSchema, required: true },
    items: { type: [itemSchema], validate: [(v) => v.length > 0 && v.length <= 50, 'An order needs 1–50 items'] },
    monthly: {
      type: new mongoose.Schema({ plan: text(60), service: { type: Number, default: null }, kit: { type: Number, default: 0 }, period: text(10) }, { _id: false }),
      default: null,
    },
    subtotal: money({ required: true }),
    deliveryFee: money({ default: 0 }),
    total: money({ required: true }),
    status: { type: String, enum: ORDER_STATUSES, default: 'pending' },
    cancelReason: text(300),
    statusHistory: { type: [historySchema], default: [] },
    notes: { type: [noteSchema], default: [] },
  },
  baseOptions()
);

schema.index({ customer: 1, createdAt: -1 });
schema.index({ status: 1, createdAt: -1 });
schema.index({ createdAt: -1 });

export const Order = mongoose.models.Order ?? mongoose.model('Order', schema);
