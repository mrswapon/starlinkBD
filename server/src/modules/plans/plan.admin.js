// /api/v1/admin/plans — list (incl. drafts), create, update, delete, reorder.
import { Router } from 'express';
import { Plan } from './plan.model.js';
import { catchAsync } from '../../utils/catchAsync.js';
import { ok, created } from '../../utils/ApiResponse.js';
import { audit } from '../../utils/audit.js';
import { text, cleanList, fieldError, wholeNumber, nextSortOrder, moveItem, findOr404 } from '../../utils/content.js';

export const planAdmin = Router();

function parse(body) {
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
    popular: !!body.popular,
    status: body.status === 'draft' ? 'draft' : 'published',
  };
}

planAdmin.get(
  '/',
  catchAsync(async (req, res) => ok(res, (await Plan.find().sort({ sortOrder: 1, createdAt: 1 })).map((d) => d.toJSON())))
);

planAdmin.post(
  '/',
  catchAsync(async (req, res) => {
    const doc = await Plan.create({ ...parse(req.body ?? {}), sortOrder: await nextSortOrder(Plan) });
    await audit(req, 'Created plan', { entity: 'plan', entityId: doc._id, summary: doc.title });
    created(res, doc.toJSON());
  })
);

planAdmin.put(
  '/:id',
  catchAsync(async (req, res) => {
    const doc = await findOr404(Plan, req.params.id);
    doc.set(parse(req.body ?? {}));
    await doc.save();
    await audit(req, 'Updated plan', { entity: 'plan', entityId: doc._id, summary: doc.title });
    ok(res, doc.toJSON());
  })
);

planAdmin.delete(
  '/:id',
  catchAsync(async (req, res) => {
    const doc = await findOr404(Plan, req.params.id);
    await doc.deleteOne();
    await audit(req, 'Deleted plan', { entity: 'plan', entityId: doc._id, summary: doc.title });
    ok(res, null, 204);
  })
);

planAdmin.post(
  '/:id/move',
  catchAsync(async (req, res) => {
    const doc = await findOr404(Plan, req.params.id);
    if (await moveItem(Plan, doc._id, Number(req.body?.dir) === -1 ? -1 : 1)) await audit(req, 'Moved plan', { entity: 'plan', entityId: doc._id, summary: doc.title });
    ok(res, { moved: true });
  })
);
