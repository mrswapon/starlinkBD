// /api/v1/admin/admins — super admins only: list, invite by email, re-send, change role,
// deactivate / reactivate, cancel an invite. (Accepting is in admin-auth: /admin/auth/invites/:token.)
import { Router } from 'express';
import { Admin } from './admin.model.js';
import { Session } from '../auth/session.model.js';
import { catchAsync } from '../../utils/catchAsync.js';
import { ok, created } from '../../utils/ApiResponse.js';
import { ApiError } from '../../utils/ApiError.js';
import { audit } from '../../utils/audit.js';
import { randomToken, sha256 } from '../../utils/tokens.js';
import { sendMail } from '../../utils/mailer.js';
import { inviteEmail } from '../../utils/emails/invite.js';
import { config } from '../../config/env.js';
import { findOr404 } from '../../utils/content.js';
import { EMAIL } from '../../utils/schema.js';
import { logger } from '../../utils/logger.js';

export const adminsAdmin = Router();
export const INVITE_HOURS = 72;

const toJson = (a) => ({ id: String(a._id), name: a.name, email: a.email, role: a.role, status: a.status, createdAt: a.createdAt, lastLoginAt: a.lastLoginAt, inviteExpires: a.inviteExpiresAt ?? null });
const activeSuperAdmins = () => Admin.countDocuments({ role: 'super_admin', status: 'active' });

// New token (only its hash is stored) + the email with the link
async function sendInvite(admin, inviterName) {
  if (!config.auth.adminPath) throw new ApiError(503, 'Invites need ADMIN_PATH in server/.env.', { code: 'NO_ADMIN_PATH' });
  const token = randomToken(32);
  admin.inviteTokenHash = sha256(token);
  admin.inviteExpiresAt = new Date(Date.now() + INVITE_HOURS * 3600 * 1000);
  await admin.save();
  const url = `${config.appUrl.replace(/\/$/, '')}/${config.auth.adminPath}/invite/${token}`;
  try {
    await sendMail({ to: admin.email, ...inviteEmail({ name: admin.name, inviterName, url, hours: INVITE_HOURS, role: admin.role }) });
  } catch (err) {
    logger.error({ err: err.message }, 'invite email failed');
    throw new ApiError(503, 'The invite was saved, but the email could not be sent. Try “Resend invite” in a minute.', { code: 'EMAIL_FAILED' });
  }
}

adminsAdmin.get(
  '/',
  catchAsync(async (req, res) => {
    const docs = await Admin.find().select('+inviteExpiresAt').sort({ createdAt: 1 });
    ok(res, docs.map(toJson));
  })
);

adminsAdmin.post(
  '/',
  catchAsync(async (req, res) => {
    const email = String(req.body?.email ?? '').trim().toLowerCase().slice(0, 120);
    const name = String(req.body?.name ?? '').trim().slice(0, 80);
    if (!EMAIL.test(email)) throw ApiError.badRequest('Enter a valid email address.', { field: 'email' });
    if (!name) throw ApiError.badRequest('Enter their name.', { field: 'name' });
    if (await Admin.exists({ email })) throw ApiError.conflict('This email already has an admin account.', { field: 'email', code: 'EMAIL_TAKEN' });
    const admin = await Admin.create({ name, email, role: req.body?.role === 'super_admin' ? 'super_admin' : 'admin', status: 'invited' });
    await audit(req, 'Invited admin', { entity: 'admin', entityId: admin._id, summary: `${name} (${email})` });
    await sendInvite(admin, req.admin.name);
    created(res, toJson(admin));
  })
);

adminsAdmin.post(
  '/:id/resend-invite',
  catchAsync(async (req, res) => {
    const admin = await findOr404(Admin, req.params.id, 'Invite not found.');
    if (admin.status !== 'invited') throw ApiError.notFound('Invite not found.');
    await sendInvite(admin, req.admin.name);
    await audit(req, 'Re-sent admin invite', { entity: 'admin', entityId: admin._id, summary: admin.email });
    ok(res, toJson(admin));
  })
);

// { role?: 'admin'|'super_admin', status?: 'active'|'disabled' }
adminsAdmin.patch(
  '/:id',
  catchAsync(async (req, res) => {
    const a = await findOr404(Admin, req.params.id, 'Admin not found.');
    if (String(a._id) === String(req.admin._id)) throw ApiError.badRequest('You can’t change your own role or access.');
    const { role, status } = req.body ?? {};
    const lastSuper = async () => a.role === 'super_admin' && a.status === 'active' && (await activeSuperAdmins()) <= 1;

    if (role) {
      if (role !== 'super_admin' && (await lastSuper())) throw ApiError.badRequest('There must be at least one active super admin.');
      a.role = role === 'super_admin' ? 'super_admin' : 'admin';
      await a.save();
      await audit(req, 'Changed admin role', { entity: 'admin', entityId: a._id, summary: `${a.name} → ${a.role === 'super_admin' ? 'Super admin' : 'Admin'}` });
    }
    if (status) {
      if (status === 'disabled' && (await lastSuper())) throw ApiError.badRequest('There must be at least one active super admin.');
      if (status === 'disabled' && a.status === 'invited') {
        await a.deleteOne();
        await audit(req, 'Cancelled admin invite', { entity: 'admin', entityId: a._id, summary: a.email });
        return ok(res, null, 204);
      }
      a.status = status === 'disabled' ? 'disabled' : 'active';
      await a.save();
      if (a.status === 'disabled') await Session.deleteMany({ ownerType: 'admin', owner: a._id }); // out right away
      await audit(req, a.status === 'disabled' ? 'Deactivated admin' : 'Reactivated admin', { entity: 'admin', entityId: a._id, summary: a.name });
    }
    ok(res, toJson(a));
  })
);
