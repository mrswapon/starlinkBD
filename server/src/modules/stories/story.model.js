// Home page stories (tall cards + full-screen viewer). No images → `bg` gradient.
import mongoose from 'mongoose';
import { baseOptions, text, imageSchema, PUBLISH } from '../../utils/schema.js';

const schema = new mongoose.Schema(
  {
    title: text(80, { required: true }),
    titleBn: text(80),
    caption: text(300),
    captionBn: text(300),
    images: { type: [imageSchema], default: [], validate: [(v) => v.length <= 10, 'At most 10 images'] },
    link: text(300),
    bg: text(200),
    status: { type: String, enum: PUBLISH, default: 'published' },
    sortOrder: { type: Number, default: 0 },
  },
  baseOptions()
);

schema.index({ status: 1, sortOrder: 1 });

export const Story = mongoose.models.Story ?? mongoose.model('Story', schema);
