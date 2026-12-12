// Internet plans: the website gets published plans; the admin gets all (drafts too).
import { Plan } from './plan.model.js';
import { parsePlanForm } from './plan.validation.js';
import { nextSortOrder, moveItem, findOr404 } from '../../utils/content.js';

const ORDER = { sortOrder: 1, createdAt: 1 };

export async function listPublished() {
  const docs = await Plan.find({ status: 'published' }).sort(ORDER);
  return docs.map((d) => d.toJSON());
}

export async function listAll() {
  const docs = await Plan.find().sort(ORDER);
  return docs.map((d) => d.toJSON());
}

export async function createPlan(body) {
  return Plan.create({ ...parsePlanForm(body), sortOrder: await nextSortOrder(Plan) });
}

export async function updatePlan(id, body) {
  const doc = await findOr404(Plan, id);
  doc.set(parsePlanForm(body));
  await doc.save();
  return doc;
}

export async function deletePlan(id) {
  const doc = await findOr404(Plan, id);
  await doc.deleteOne();
  return doc;
}

export async function movePlan(id, dir) {
  const doc = await findOr404(Plan, id);
  return { doc, moved: await moveItem(Plan, doc._id, dir) };
}
