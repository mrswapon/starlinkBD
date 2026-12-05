// All API routes, mounted at /api/v1 in app.js.
// Each step of backend.md adds its module router here, e.g.
//   router.use('/products', productRoutes);            (Step 4, public)
//   router.use('/admin', requireAdmin, adminRoutes);    (Step 5+, admin only)
import { Router } from 'express';
import { ok } from '../utils/ApiResponse.js';
import { dbState } from '../config/db.js';

export const router = Router();

// Health check: is the API up, and can it reach MongoDB?
router.get('/health', (req, res) => {
  ok(res, { status: 'ok', db: dbState(), uptime: Math.round(process.uptime()) });
});
