// Checks and cleans the admin service form.
import { text, fieldError, wholeNumber } from '../../utils/content.js';
import { cleanImages } from '../../services/cloudinary.js';

export const MAX_SERVICE_IMAGES = 1; // one photo per service

export function parseServiceForm(body) {
  const name = text(body.name, 80);
  if (!name) throw fieldError('Enter a service name.', 'name');
  const price = wholeNumber(body.price);
  if (!Number.isInteger(price) || price < 0) throw fieldError('Enter a price in whole taka.', 'price');
  return {
    name,
    nameBn: text(body.nameBn, 80),
    description: text(body.description, 100),
    descriptionBn: text(body.descriptionBn, 100),
    price,
    images: cleanImages(body.images, 'services', MAX_SERVICE_IMAGES),
    status: body.status === 'draft' ? 'draft' : 'published',
  };
}
