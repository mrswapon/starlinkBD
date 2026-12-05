// Site settings: ONE document (_id 'site'). Same fields as SETTINGS_FIELDS in the
// frontend contentService.js; `bn` holds the Bangla versions (empty = English shown).
import mongoose from 'mongoose';
import { cleanJson, qaSchema } from '../../utils/schema.js';

export const SETTINGS_FIELDS = [
  'phone', 'email', 'office', 'hours', 'heroTitle', 'heroSubtitle', 'setupPrompt', 'anywhereTitle', 'anywhereText',
  'heroHeadline', 'heroPoints', 'plansTitle', 'plansLead', 'storiesTitle', 'storiesLead', 'contactTitle', 'contactLead', 'shopTitle', 'shopLead',
  'orderInfo', 'orderImportant', 'orderArea', 'footerCopyright', 'footerNote',
];

const LONG = new Set(['orderInfo', 'orderImportant', 'heroPoints']);
const textFields = () => Object.fromEntries(SETTINGS_FIELDS.map((f) => [f, { type: String, trim: true, maxlength: LONG.has(f) ? 2000 : 300, default: '' }]));
const qaList = { type: [qaSchema], default: [], validate: [(v) => v.length <= 20, 'At most 20 questions'] };

const bnSchema = new mongoose.Schema({ ...textFields(), faqs: qaList, heroQuestions: qaList }, { _id: false });

const schema = new mongoose.Schema(
  {
    _id: { type: String, default: 'site' },
    ...textFields(),
    shippingFee: { type: Number, min: 0, default: 0 },
    deliveryDays: { type: Number, min: 1, max: 60, default: 5 },
    faqs: qaList,
    heroQuestions: qaList,
    bn: { type: bnSchema, default: () => ({}) },
  },
  { timestamps: true, toJSON: cleanJson(), toObject: cleanJson() }
);

export const Settings = mongoose.models.Settings ?? mongoose.model('Settings', schema, 'settings');
