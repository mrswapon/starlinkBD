// Checks and cleans the admin story form.
import { text, fieldError } from '../../utils/content.js';
import { cleanImages } from '../../services/cloudinary.js';

export const MAX_STORY_IMAGES = 1; // one photo per story

export function parseStoryForm(body) {
  const title = text(body.title, 80);
  if (!title) throw fieldError('Enter a title.', 'title');
  const link = text(body.link, 300);
  if (link && !/^(\/(?!\/)|https:\/\/)/.test(link)) throw fieldError('Links must start with / (a page on this site) or https://', 'link');
  return {
    title,
    titleBn: text(body.titleBn, 80),
    caption: text(body.caption, 100),
    captionBn: text(body.captionBn, 100),
    link,
    images: cleanImages(body.images, 'stories', MAX_STORY_IMAGES),
    status: body.status === 'draft' ? 'draft' : 'published',
  };
}
