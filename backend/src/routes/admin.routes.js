// Everything under /api/v1/admin (except /admin/auth) — signed-in admins only.
// Each line: URL → the module that handles it (src/modules/<name>/<name>.admin.routes.js).
import { Router } from 'express';
import { requireAdmin } from '../middlewares/auth.js';
import { authorize } from '../middlewares/authorize.js';
import { productAdminRoutes } from '../modules/products/product.admin.routes.js';
import { categoryAdminRoutes } from '../modules/categories/category.admin.routes.js';
import { planAdminRoutes } from '../modules/plans/plan.admin.routes.js';
import { storyAdminRoutes } from '../modules/stories/story.admin.routes.js';
import { settingsAdminRoutes } from '../modules/settings/settings.admin.routes.js';
import { pricingAdminRoutes } from '../modules/pricing/pricing.admin.routes.js';
import { orderAdminRoutes } from '../modules/orders/order.admin.routes.js';
import { supportRequestAdminRoutes, priceCheckAdminRoutes } from '../modules/requests/request.admin.routes.js';
import { customerAdminRoutes } from '../modules/customers/customer.admin.routes.js';
import { adminAdminRoutes } from '../modules/admins/admin.admin.routes.js';
import { dashboardAdminRoutes } from '../modules/dashboard/dashboard.admin.routes.js';
import { alertAdminRoutes } from '../modules/alerts/alert.admin.routes.js';
import { auditAdminRoutes } from '../modules/audit/audit.admin.routes.js';
import { uploadAdminRoutes } from '../modules/uploads/upload.admin.routes.js';

export const adminRoutes = Router();
adminRoutes.use(requireAdmin);

// content
adminRoutes.use('/products', productAdminRoutes);
adminRoutes.use('/categories', categoryAdminRoutes);
adminRoutes.use('/plans', planAdminRoutes);
adminRoutes.use('/stories', storyAdminRoutes);
adminRoutes.use('/settings', settingsAdminRoutes);
adminRoutes.use('/pricing', pricingAdminRoutes);
adminRoutes.use('/uploads', uploadAdminRoutes);

// operations
adminRoutes.use('/orders', orderAdminRoutes);
adminRoutes.use('/requests', supportRequestAdminRoutes);
adminRoutes.use('/price-checks', priceCheckAdminRoutes);
adminRoutes.use('/customers', customerAdminRoutes);
adminRoutes.use(dashboardAdminRoutes); // /dashboard, /counts, /earnings
adminRoutes.use(alertAdminRoutes); // /alerts, /alerts/seen, /alert-settings

// team (super admins only)
adminRoutes.use('/admins', authorize('super_admin'), adminAdminRoutes);
adminRoutes.use('/audit-logs', auditAdminRoutes);
