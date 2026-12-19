// Home page stories (square cards, one photo each, view only). No images → `bg` gradient.
import mongoose from 'mongoose';
import { baseOptions, text, imageSchema, PUBLISH } from '../../utils/schema.js';

const schema = new mongoose.Schema(
  {
    title: text(80, { required: true }),
    titleBn: text(80),
    caption: text(100),
    captionBn: text(100),
    images: { type: [imageSchema], default: [], validate: [(v) => v.length <= 1, 'At most 1 image'] },
    link: text(300),
    bg: text(200),
    status: { type: String, enum: PUBLISH, default: 'published' },
    sortOrder: { type: Number, default: 0 },
  },
  baseOptions()
);

schema.index({ status: 1, sortOrder: 1 });

export const Story = mongoose.models.Story ?? mongoose.model('Story', schema);
