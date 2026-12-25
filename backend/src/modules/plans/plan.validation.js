// Checks and cleans the admin plan form.
import { text, cleanList, fieldError, wholeNumber } from '../../utils/content.js';
import { cleanImages } from '../../services/cloudinary.js';

export const MAX_PLAN_IMAGES = 1; // one photo per plan

export function parsePlanForm(body) {
  const title = text(body.title, 60);
  if (!title) throw fieldError('Enter a plan name.', 'title');
  const price = wholeNumber(body.price, null);
  if (price !== null && (!Number.isInteger(price) || price < 0)) throw fieldError('Enter a price in whole taka, or leave empty for “Contact us”.', 'price');
  const hardwareUpfront = wholeNumber(body.hardwareUpfront, 0);
  const kitMonthly = wholeNumber(body.kitMonthly, 0);
  if (!Number.isInteger(hardwareUpfront) || hardwareUpfront < 0) throw fieldError('Enter the hardware cost in whole taka (0 if none).', 'hardwareUpfront');
  if (!Number.isInteger(kitMonthly) || kitMonthly < 0) throw fieldError('Enter the monthly kit fee in whole taka (0 if none).', 'kitMonthly');
  return {
    title,
    titleBn: text(body.titleBn, 60),
    description: text(body.description, 200),
    descriptionBn: text(body.descriptionBn, 200),
    features: cleanList(body.features),
    featuresBn: cleanList(body.featuresBn),
    price,
    billingPeriod: body.billingPeriod === 'year' ? 'year' : 'month',
    ctaType: body.ctaType === 'quote' ? 'quote' : 'order',
    hardwareUpfront,
    kitMonthly,
    images: cleanImages(body.images, 'plans', MAX_PLAN_IMAGES),
    popular: !!body.popular,
    status: body.status === 'draft' ? 'draft' : 'published',
  };
}
