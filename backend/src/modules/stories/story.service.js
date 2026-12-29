// Home page stories: the website gets published ones; the admin gets all (drafts too).
import { Story } from './story.model.js';
import { parseStoryForm } from './story.validation.js';
import { STORY_GRADIENTS } from '../../seed/content.js';
import { nextSortOrder, moveItem, findOr404 } from '../../utils/content.js';
import { destroyImages, removedImages } from '../../services/cloudinary.js';

const ORDER = { sortOrder: 1, createdAt: 1 };

export async function listPublished() {
  const docs = await Story.find({ status: 'published' }).sort(ORDER);
  return docs.map((d) => d.toJSON());
}

export async function listAll() {
  const docs = await Story.find().sort(ORDER);
  return docs.map((d) => d.toJSON());
}

export async function createStory(body) {
  const data = parseStoryForm(body);
  const count = await Story.countDocuments();
  // fallback background when a story has no photos (picked automatically)
  return Story.create({ ...data, bg: STORY_GRADIENTS[count % STORY_GRADIENTS.length], sortOrder: await nextSortOrder(Story) });
}

export async function updateStory(id, body) {
  const doc = await findOr404(Story, id);
  const before = doc.images.map((i) => i.toObject());
  const data = parseStoryForm(body);
  doc.set(data);
  if (!doc.bg) doc.bg = STORY_GRADIENTS[0];
  await doc.save();
  destroyImages(removedImages(before, data.images));
  return doc;
}

export async function deleteStory(id) {
  const doc = await findOr404(Story, id);
  await doc.deleteOne();
  destroyImages(doc.images.map((i) => i.publicId));
  return doc;
}

export async function moveStory(id, dir) {
  const doc = await findOr404(Story, id);
  return { doc, moved: await moveItem(Story, doc._id, dir) };
}
