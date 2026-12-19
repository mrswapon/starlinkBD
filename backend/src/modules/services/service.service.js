// Services: the website gets published ones; the admin gets all (drafts too).
import { Service } from './service.model.js';
import { parseServiceForm } from './service.validation.js';
import { nextSortOrder, moveItem, findOr404 } from '../../utils/content.js';
import { destroyImages, removedImages } from '../../services/cloudinary.js';

const ORDER = { sortOrder: 1, createdAt: 1 };

export async function listPublished() {
  const docs = await Service.find({ status: 'published' }).sort(ORDER);
  return docs.map((d) => d.toJSON());
}

export async function listAll() {
  const docs = await Service.find().sort(ORDER);
  return docs.map((d) => d.toJSON());
}

export async function createService(body) {
  const data = parseServiceForm(body);
  return Service.create({ ...data, sortOrder: await nextSortOrder(Service) });
}

export async function updateService(id, body) {
  const doc = await findOr404(Service, id, 'Service not found.');
  const before = doc.images.map((i) => i.toObject());
  const data = parseServiceForm(body);
  doc.set(data);
  await doc.save();
  destroyImages(removedImages(before, data.images));
  return doc;
}

export async function deleteService(id) {
  const doc = await findOr404(Service, id, 'Service not found.');
  await doc.deleteOne();
  destroyImages(doc.images.map((i) => i.publicId));
  return doc;
}

export async function moveService(id, dir) {
  const doc = await findOr404(Service, id, 'Service not found.');
  return { doc, moved: await moveItem(Service, doc._id, dir) };
}
