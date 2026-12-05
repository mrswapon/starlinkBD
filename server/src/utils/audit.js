// Activity log: audit(req, 'Signed in', { entity, entityId, summary, changes })
// Never throws — a failed log line must not break the request.
import { AuditLog } from '../modules/audit/auditLog.model.js';
import { logger } from './logger.js';

export async function audit(req, action, { entity = '', entityId = '', summary = '', changes = null, admin = req.admin } = {}) {
  try {
    await AuditLog.create({ admin: admin?._id ?? null, adminName: admin?.name ?? '', action, entity, entityId: String(entityId ?? ''), summary, changes, ip: req.ip ?? '' });
  } catch (err) {
    logger.warn({ err: err.message, action }, 'audit log write failed');
  }
}
