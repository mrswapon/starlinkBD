// Admin accounts request handlers (Admins page + invite links).
import * as adminService from './admin.service.js';
import { parseInviteForm } from './admin.validation.js';
import { audit } from '../audit/audit.service.js';
import { catchAsync } from '../../utils/catchAsync.js';
import { ok, created } from '../../utils/ApiResponse.js';

// ── Admins page (super admins only) ──
export const list = catchAsync(async (req, res) => ok(res, await adminService.listAdmins()));

export const invite = catchAsync(async (req, res) => {
  const form = parseInviteForm(req.body);
  const admin = await adminService.inviteAdmin(form, req.admin.name, (a) =>
    audit(req, 'Invited admin', { entity: 'admin', entityId: a._id, summary: `${a.name} (${a.email})` })
  );
  created(res, adminService.toAdminJson(admin));
});

export const resendInvite = catchAsync(async (req, res) => {
  const admin = await adminService.resendInvite(req.params.id, req.admin.name);
  await audit(req, 'Re-sent admin invite', { entity: 'admin', entityId: admin._id, summary: admin.email });
  ok(res, adminService.toAdminJson(admin));
});

export const update = catchAsync(async (req, res) => {
  const { admin, cancelled } = await adminService.updateAdmin(req.params.id, req.admin._id, req.body ?? {}, (action, summary) =>
    audit(req, action, { entity: 'admin', entityId: req.params.id, summary })
  );
  if (cancelled) return ok(res, null, 204);
  ok(res, adminService.toAdminJson(admin));
});

// ── invite link (no sign-in) ──
export const getInvite = catchAsync(async (req, res) => ok(res, await adminService.getInvite(req.params.token)));

export const acceptInvite = catchAsync(async (req, res) => {
  const a = await adminService.acceptInvite(req.params.token, req.valid.body);
  await audit(req, 'Accepted invite', { admin: a, entity: 'admin', entityId: a._id, summary: a.email });
  ok(res, { accepted: true });
});
