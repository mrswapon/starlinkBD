// /api/v1/admin/requests (support form) and /api/v1/admin/price-checks (leads):
// list, change status / assignee, internal notes.
import { Router } from 'express';
import { SupportRequest } from './supportRequest.model.js';
import { PriceCheck } from './priceCheck.model.js';
import { Admin } from '../admins/admin.model.js';
import { catchAsync } from '../../utils/catchAsync.js';
import { ok } from '../../utils/ApiResponse.js';
import { ApiError } from '../../utils/ApiError.js';
import { audit } from '../../utils/audit.js';
import { findOr404, isId } from '../../utils/content.js';

export const STATUSES = { support: ['new', 'in_progress', 'resolved'], priceCheck: ['new', 'contacted', 'closed'] };

export const toRequestJson = (doc) => {
  const r = doc.toJSON();
  return {
    ...r,
    customerId: r.customer ? String(r.customer) : null,
    assignedTo: r.assignedTo ? String(r.assignedTo) : null,
    notes: (r.notes ?? []).map((n) => ({ id: String(n._id), text: n.text, by: n.by, at: n.at })),
  };
};

function router(Model, kind) {
  const r = Router();

  r.get('/', catchAsync(async (req, res) => ok(res, (await Model.find().sort({ createdAt: -1 }).limit(2000)).map(toRequestJson))));

  r.patch(
    '/:id',
    catchAsync(async (req, res) => {
      const doc = await findOr404(Model, req.params.id, 'Request not found.');
      const { status, assignedTo } = req.body ?? {};
      if (status !== undefined) {
        if (!STATUSES[kind].includes(status)) throw ApiError.badRequest('Unknown status.', { code: 'BAD_STATUS' });
        doc.status = status;
      }
      if (assignedTo !== undefined) {
        if (assignedTo && !(isId(assignedTo) && (await Admin.exists({ _id: assignedTo, status: 'active' })))) throw ApiError.badRequest('Choose an active admin.', { field: 'assignedTo' });
        doc.assignedTo = assignedTo || null;
      }
      await doc.save();
      await audit(req, `Updated ${kind === 'support' ? 'support' : 'price check'} request`, { entity: kind, entityId: doc._id, summary: `${doc.name ?? doc.address} → ${doc.status}` });
      ok(res, toRequestJson(doc));
    })
  );

  r.post(
    '/:id/notes',
    catchAsync(async (req, res) => {
      const text = typeof req.body?.text === 'string' ? req.body.text.trim().slice(0, 1000) : '';
      if (!text) throw ApiError.badRequest('Write a note first.', { field: 'note', code: 'note' });
      const doc = await findOr404(Model, req.params.id, 'Request not found.');
      doc.notes.push({ text, by: req.admin.name, at: new Date() });
      await doc.save();
      ok(res, toRequestJson(doc));
    })
  );
  return r;
}

export const supportAdmin = router(SupportRequest, 'support');
export const priceCheckAdmin = router(PriceCheck, 'priceCheck');
