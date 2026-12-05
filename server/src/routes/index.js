// All API routes, mounted at /api/v1 in app.js.
// Each step of backend.md adds its module router here, e.g.
//   router.use('/products', productRoutes);            (Step 4, public)
//   router.use('/admin', requireAdmin, adminRoutes);    (Step 5+, admin only)
import { Router } from 'express';
import { ok } from '../utils/ApiResponse.js';
import { dbState } from '../config/db.js';
import { publicRouter } from './public.routes.js';
import { adminAuthRouter } from '../modules/admin-auth/adminAuth.routes.js';
import { adminRouter } from './admin.routes.js';
import { customerAuthRouter } from '../modules/auth/customerAuth.routes.js';
import { customerRouter } from './customer.routes.js';
import { notificationRouter } from '../modules/notifications/notification.routes.js';

export const router = Router();

// Health check: is the API up, and can it reach MongoDB?
router.get('/health', (req, res) => {
  ok(res, { status: 'ok', db: dbState(), uptime: Math.round(process.uptime()) });
});

// Step 4: public website content (categories, products, plans, stories, settings)
router.use(publicRouter);

// Step 5: admin sign-in + My account
router.use('/admin/auth', adminAuthRouter);

// Step 6+: admin panel (signed-in admins only)
router.use('/admin', adminRouter);

// Step 7: website customer accounts
router.use('/auth', customerAuthRouter);

// Step 8: orders, My orders, support form, setup price + price checks
router.use(customerRouter);

// Step 9: the customer's order updates (website bell)
router.use('/notifications', notificationRouter);
