// Checks and cleans the admin category form.
import { Category } from './category.model.js';
import { slugify } from '../../utils/schema.js';
import { text, fieldError } from '../../utils/content.js';

export async function parseCategoryForm(body, existing) {
  const name = text(body.name, 60);
  const slug = slugify(name);
  if (!name || !slug) throw fieldError('Enter a category name.', 'name');
  const clash = await Category.findOne({ slug }, '_id');
  if (clash && String(clash._id) !== String(existing?._id)) throw fieldError('A category with this name already exists.', 'name');
  return { name, slug, ...(body.nameBn !== undefined ? { nameBn: text(body.nameBn, 60) } : {}) };
}
