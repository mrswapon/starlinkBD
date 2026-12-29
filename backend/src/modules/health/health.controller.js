// Health check for uptime monitors: 200 when the API and MongoDB work, 503 when the
// database is unreachable (so the monitor alerts). Shows no versions or secrets.
import { dbState } from '../../config/db.js';

export function health(req, res) {
  const db = dbState();
  const up = db === 'connected';
  res.status(up ? 200 : 503).json({ success: up, data: { status: up ? 'ok' : 'degraded', db, uptime: Math.round(process.uptime()) } });
}
