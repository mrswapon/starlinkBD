// Who gets team alerts by email / SMS (Admin → Alerts, super admin). ONE document.
import mongoose from 'mongoose';
import { cleanJson, EMAIL, BD_PHONE } from '../../utils/schema.js';

const channels = (email, sms) => ({
  type: new mongoose.Schema({ email: { type: Boolean, default: email }, sms: { type: Boolean, default: sms } }, { _id: false }),
  default: () => ({}),
});

const schema = new mongoose.Schema(
  {
    _id: { type: String, default: 'alerts' },
    emails: { type: [{ type: String, lowercase: true, trim: true, match: EMAIL }], default: [], validate: [(v) => v.length <= 10, 'Up to 10 emails'] },
    phones: { type: [{ type: String, trim: true, match: BD_PHONE }], default: [], validate: [(v) => v.length <= 10, 'Up to 10 phone numbers'] },
    events: {
      type: new mongoose.Schema({ order: channels(true, true), request: channels(true, false), priceCheck: channels(true, false) }, { _id: false }),
      default: () => ({}),
    },
  },
  { timestamps: true, toJSON: cleanJson(), toObject: cleanJson() }
);

export const AlertSettings = mongoose.models.AlertSettings ?? mongoose.model('AlertSettings', schema, 'alertSettings');
