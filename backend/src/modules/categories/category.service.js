// Product categories: list, create, rename, delete (blocked while used), reorder.
import { Category } from './category.model.js';
import { Product } from '../products/product.model.js';
import { parseCategoryForm } from './category.validation.js';
import { ApiError } from '../../utils/ApiError.js';
import { nextSortOrder, moveItem, findOr404 } from '../../utils/content.js';

export async function listAll() {
  const docs = await Category.find().sort({ sortOrder: 1, createdAt: 1 });
  return docs.map((d) => d.toJSON());
}

export async function createCategory(body) {
  return Category.create({ ...(await parseCategoryForm(body)), sortOrder: await nextSortOrder(Category) });
}

export async function updateCategory(id, body) {
  const doc = await findOr404(Category, id);
  doc.set(await parseCategoryForm(body, doc));
  await doc.save();
  return doc;
}

export async function deleteCategory(id) {
  const doc = await findOr404(Category, id);
  const used = await Product.countDocuments({ category: doc._id });
  if (used) throw ApiError.conflict(`This category is used by ${used} product${used > 1 ? 's' : ''}. Move them to another category first.`, { code: 'IN_USE' });
  await doc.deleteOne();
  return doc;
}

// → { doc, moved } (moved is false at the top / bottom of the list)
export async function moveCategory(id, dir) {
  const doc = await findOr404(Category, id);
  return { doc, moved: await moveItem(Category, doc._id, dir) };
}
