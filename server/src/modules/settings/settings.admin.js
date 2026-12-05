// /api/v1/admin/settings — read + save all site texts (English + Bangla), FAQs,
// home page questions, shipping fee and delivery days. Same rules as the admin form.
import { Router } from 'express';
import { Settings, SETTINGS_FIELDS } from './settings.model.js';
import { catchAsync } from '../../utils/catchAsync.js';
import { ok } from '../../utils/ApiResponse.js';
import { audit } from '../../utils/audit.js';
import { text, fieldError, wholeNumber } from '../../utils/content.js';
import { EMAIL } from '../../utils/schema.js';

export const settingsAdmin = Router();

const LONG = new Set(['orderInfo', 'orderImportant', 'heroPoints']);
const REQUIRED = { plansTitle: 'the Plans heading', storiesTitle: 'the Stories heading', contactTitle: 'the Support heading', shopTitle: 'the Shop heading' };
const qa = (list, qMax, aMax) => (Array.isArray(list) ? list : []).map((f) => ({ q: text(f?.q, qMax), a: text(f?.a, aMax) })).filter((f) => f.q || f.a);
const textsOf = (src = {}) => Object.fromEntries(SETTINGS_FIELDS.map((f) => [f, text(src[f], LONG.has(f) ? 2000 : 300)]));

function parse(input) {
  if (!text(input.heroTitle)) throw fieldError('Enter the hero title.', 'heroTitle');
  if (input.email && !EMAIL.test(text(input.email))) throw fieldError('Enter a valid email address.', 'email');
  const shippingFee = wholeNumber(input.shippingFee, 0);
  const deliveryDays = wholeNumber(input.deliveryDays, 0);
  if (!Number.isInteger(shippingFee) || shippingFee < 0) throw fieldError('Enter the shipping fee in whole taka (0 for free).', 'shippingFee');
  if (!Number.isInteger(deliveryDays) || deliveryDays < 1 || deliveryDays > 60) throw fieldError('Enter delivery time in days (1–60).', 'deliveryDays');
  if (!text(input.anywhereTitle)) throw fieldError('Enter a title for the second home page card.', 'anywhereTitle');
  for (const [key, what] of Object.entries(REQUIRED)) {
    if (input[key] !== undefined && !text(input[key])) throw fieldError(`Enter ${what}.`, key);
  }

  const faqs = qa(input.faqs, 120, 500);
  if (faqs.some((f) => !f.q || !f.a)) throw fieldError('Each FAQ needs both a question and an answer.', 'faqs');
  if (faqs.length > 8) throw fieldError('Use at most 8 FAQ items.', 'faqs');
  const heroQuestions = qa(input.heroQuestions, 60, 600);
  if (heroQuestions.some((f) => !f.q || !f.a)) throw fieldError('Each home page question needs both a question and an answer.', 'heroQuestions');
  if (heroQuestions.length > 3) throw fieldError('Use at most 3 home page questions.', 'heroQuestions');

  // Bangla: optional, same fields (empty = English shown)
  const inBn = input.bn ?? {};
  const bnFaqs = qa(inBn.faqs, 120, 500);
  const bnQuestions = qa(inBn.heroQuestions, 60, 600);
  if (bnFaqs.some((f) => !f.q || !f.a)) throw fieldError('Each Bangla FAQ needs both a question and an answer.', 'faqs');
  if (bnQuestions.some((f) => !f.q || !f.a)) throw fieldError('Each Bangla home page question needs both a question and an answer.', 'heroQuestions');
  if (bnFaqs.length > 8 || bnQuestions.length > 3) throw fieldError('Too many Bangla questions.', 'faqs');

  return { ...textsOf(input), faqs, heroQuestions, shippingFee, deliveryDays, bn: { ...textsOf(inBn), faqs: bnFaqs, heroQuestions: bnQuestions } };
}

const json = (doc) => {
  const { id: _id, createdAt: _c, ...settings } = doc.toJSON();
  return settings;
};

settingsAdmin.get(
  '/',
  catchAsync(async (req, res) => ok(res, json((await Settings.findById('site')) ?? new Settings())))
);

settingsAdmin.put(
  '/',
  catchAsync(async (req, res) => {
    const data = parse(req.body ?? {});
    const doc = (await Settings.findById('site')) ?? new Settings({ _id: 'site' });
    doc.set(data);
    await doc.save();
    await audit(req, 'Updated site settings', { entity: 'settings', entityId: 'site', summary: 'Site settings' });
    ok(res, json(doc));
  })
);
