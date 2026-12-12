// Every API route, mounted at /api/v1 in app.js.
// Each line: URL → the module that handles it (src/modules/<name>/<name>.routes.js).
import { Router } from 'express';
import { healthRoutes } from '../modules/health/health.routes.js';
import { authRoutes } from '../modules/auth/auth.routes.js';
import { categoryRoutes } from '../modules/categories/category.routes.js';
import { productRoutes } from '../modules/products/product.routes.js';
import { planRoutes } from '../modules/plans/plan.routes.js';
import { storyRoutes } from '../modules/stories/story.routes.js';
import { settingsRoutes } from '../modules/settings/settings.routes.js';
import { pricingRoutes } from '../modules/pricing/pricing.routes.js';
import { orderRoutes } from '../modules/orders/order.routes.js';
import { supportRequestRoutes, priceCheckRoutes } from '../modules/requests/request.routes.js';
import { notificationRoutes } from '../modules/notifications/notification.routes.js';
import { adminAuthRoutes } from '../modules/admin-auth/adminAuth.routes.js';
import { adminRoutes } from './admin.routes.js';

export const router = Router();

router.use('/health', healthRoutes);

// ── website ──
router.use('/auth', authRoutes); // customer accounts
router.use('/categories', categoryRoutes);
router.use('/products', productRoutes);
router.use('/plans', planRoutes);
router.use('/stories', storyRoutes);
router.use('/settings', settingsRoutes); // /settings/public
router.use('/pricing', pricingRoutes); // /pricing/quote
router.use('/orders', orderRoutes);
router.use('/support-requests', supportRequestRoutes);
router.use('/price-checks', priceCheckRoutes);
router.use('/notifications', notificationRoutes);

// ── admin dashboard ──
router.use('/admin/auth', adminAuthRoutes); // sign-in (no session needed)
router.use('/admin', adminRoutes); // everything else: signed-in admins only
