// Activity log.
//   audit(req, 'Signed in', { entity, entityId, summary, changes }) — writes one line; never throws
//   listRecent(limit) — the newest lines, in the shape the Admins page uses
import { AuditLog } from './auditLog.model.js';
import { logger } from '../../utils/logger.js';

export async function audit(req, action, { entity = '', entityId = '', summary = '', changes = null, admin = req.admin } = {}) {
  try {
    await AuditLog.create({ admin: admin?._id ?? null, adminName: admin?.name ?? '', action, entity, entityId: String(entityId ?? ''), summary, changes, ip: req.ip ?? '' });
  } catch (err) {
    logger.warn({ err: err.message, action }, 'audit log write failed');
  }
}

export async function listRecent(limit) {
  const logs = await AuditLog.find().sort({ at: -1 }).limit(limit);
  return logs.map((l) => ({ id: String(l._id), actor: l.adminName || 'System', action: l.action, target: l.summary, at: l.at }));
}
