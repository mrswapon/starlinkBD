// Admin accounts (super admins only): list, invite by email, re-send, change role,
// deactivate / reactivate, cancel an invite — and accepting an invite (the emailed link).
import mongoose from 'mongoose';
import argon2 from 'argon2';
import { Admin } from './admin.model.js';
import { Session } from '../auth/session.model.js';
import { passwordError } from '../admin-auth/adminAuth.service.js';
import { ApiError } from '../../utils/ApiError.js';
import { randomToken, sha256 } from '../../utils/tokens.js';
import { findOr404 } from '../../utils/content.js';
import { logger } from '../../utils/logger.js';
import { sendMail } from '../../services/mailer.js';
import { inviteEmail } from '../../services/emails/invite.email.js';
import { config } from '../../config/env.js';

export const INVITE_HOURS = 72;
const INVALID_INVITE = 'This invite link is invalid or has expired. Ask a super admin to send a new one.';

export const toAdminJson = (a) => ({ id: String(a._id), name: a.name, email: a.email, role: a.role, status: a.status, createdAt: a.createdAt, lastLoginAt: a.lastLoginAt, inviteExpires: a.inviteExpiresAt ?? null });
const activeSuperAdmins = () => Admin.countDocuments({ role: 'super_admin', status: 'active' });

// New token (only its hash is stored) + the email with the link
async function sendInvite(admin, inviterName) {
  if (!config.auth.adminPath) throw new ApiError(503, 'Invites need ADMIN_PATH in backend/.env.', { code: 'NO_ADMIN_PATH' });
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

export async function listAdmins() {
  const docs = await Admin.find().select('+inviteExpiresAt').sort({ createdAt: 1 });
  return docs.map(toAdminJson);
}

// The audit line is written by the caller BEFORE the email goes out (onCreated)
export async function inviteAdmin({ email, name, role }, inviterName, onCreated) {
  if (await Admin.exists({ email })) throw ApiError.conflict('This email already has an admin account.', { field: 'email', code: 'EMAIL_TAKEN' });
  const admin = await Admin.create({ name, email, role, status: 'invited' });
  await onCreated?.(admin);
  await sendInvite(admin, inviterName);
  return admin;
}

export async function resendInvite(id, inviterName) {
  const admin = await findOr404(Admin, id, 'Invite not found.');
  if (admin.status !== 'invited') throw ApiError.notFound('Invite not found.');
  await sendInvite(admin, inviterName);
  return admin;
}

// { role?: 'admin'|'super_admin', status?: 'active'|'disabled' }
// onChange(action, summary) is called right after each saved change (the audit line).
// → { admin, cancelled } (cancelled = an invite was removed)
export async function updateAdmin(id, currentAdminId, { role, status } = {}, onChange = async () => {}) {
  const a = await findOr404(Admin, id, 'Admin not found.');
  if (String(a._id) === String(currentAdminId)) throw ApiError.badRequest('You can’t change your own role or access.');
  const lastSuper = async () => a.role === 'super_admin' && a.status === 'active' && (await activeSuperAdmins()) <= 1;

  if (role) {
    if (role !== 'super_admin' && (await lastSuper())) throw ApiError.badRequest('There must be at least one active super admin.');
    a.role = role === 'super_admin' ? 'super_admin' : 'admin';
    await a.save();
    await onChange('Changed admin role', `${a.name} → ${a.role === 'super_admin' ? 'Super admin' : 'Admin'}`);
  }
  if (status) {
    if (status === 'disabled' && (await lastSuper())) throw ApiError.badRequest('There must be at least one active super admin.');
    if (status === 'disabled' && a.status === 'invited') {
      await a.deleteOne();
      await onChange('Cancelled admin invite', a.email);
      return { admin: a, cancelled: true };
    }
    a.status = status === 'disabled' ? 'disabled' : 'active';
    await a.save();
    if (a.status === 'disabled') await Session.deleteMany({ ownerType: 'admin', owner: a._id }); // out right away
    await onChange(a.status === 'disabled' ? 'Deactivated admin' : 'Reactivated admin', a.name);
  }
  return { admin: a, cancelled: false };
}

// ── accepting an invite (no sign-in; the token from the email is the proof) ──
async function findInvite(token) {
  if (typeof token !== 'string' || token.length < 20 || token.length > 200) return null;
  return Admin.findOne({ status: 'invited', inviteTokenHash: sha256(token), inviteExpiresAt: mongoose.trusted({ $gt: new Date() }) }).select('+inviteTokenHash +inviteExpiresAt');
}

export async function getInvite(token) {
  const a = await findInvite(token);
  if (!a) throw ApiError.notFound(INVALID_INVITE, { code: 'INVALID_INVITE' });
  return { name: a.name, email: a.email, role: a.role };
}

export async function acceptInvite(token, { name, password }) {
  const a = await findInvite(token);
  if (!a) throw ApiError.notFound(INVALID_INVITE, { code: 'INVALID_INVITE' });
  const err = passwordError(password);
  if (err) throw ApiError.badRequest(err, { field: 'password', code: 'password' });
  a.name = name.trim().slice(0, 80) || a.name;
  a.passwordHash = await argon2.hash(password, { type: argon2.argon2id });
  a.status = 'active';
  a.inviteTokenHash = undefined;
  a.inviteExpiresAt = undefined;
  await a.save();
  return a;
}
