// Everything under /api/v1/admin (except /admin/auth) — signed-in admins only.
//   Step 6: content (products, categories, plans, stories, settings), uploads, activity log
//   Step 9: operations (orders, requests, price checks, customers, admins, dashboard, earnings, pricing, alerts)
import { Router } from 'express';
import { z } from 'zod';
import { requireAdmin } from '../middlewares/auth.js';
import { authorize } from '../middlewares/authorize.js';
import { validate } from '../middlewares/validate.js';
import { catchAsync } from '../utils/catchAsync.js';
import { ok } from '../utils/ApiResponse.js';
import { signUpload, UPLOAD_FOLDERS } from '../utils/cloudinary.js';
import { AuditLog } from '../modules/audit/auditLog.model.js';
import { productAdmin } from '../modules/products/product.admin.js';
import { categoryAdmin } from '../modules/categories/category.admin.js';
import { planAdmin } from '../modules/plans/plan.admin.js';
import { storyAdmin } from '../modules/stories/story.admin.js';
import { settingsAdmin } from '../modules/settings/settings.admin.js';
import { orderAdmin } from '../modules/orders/order.admin.js';
import { supportAdmin, priceCheckAdmin } from '../modules/requests/request.admin.js';
import { customerAdmin } from '../modules/customers/customer.admin.js';
import { adminsAdmin } from '../modules/admins/admin.admin.js';
import { dashboardAdmin } from '../modules/dashboard/dashboard.admin.js';
import { pricingAdmin } from '../modules/pricing/pricing.admin.js';
import { alertAdmin } from '../modules/alerts/alert.admin.js';

export const adminRouter = Router();
adminRouter.use(requireAdmin);

adminRouter.use('/products', productAdmin);
adminRouter.use('/categories', categoryAdmin);
adminRouter.use('/plans', planAdmin);
adminRouter.use('/stories', storyAdmin);
adminRouter.use('/settings', settingsAdmin);

// Step 9: operations
adminRouter.use('/orders', orderAdmin);
adminRouter.use('/requests', supportAdmin);
adminRouter.use('/price-checks', priceCheckAdmin);
adminRouter.use('/customers', customerAdmin);
adminRouter.use('/admins', authorize('super_admin'), adminsAdmin);
adminRouter.use('/pricing', pricingAdmin);
adminRouter.use(dashboardAdmin); // /dashboard, /counts, /earnings
adminRouter.use(alertAdmin); // /alerts, /alerts/seen, /alert-settings

// Signed Cloudinary upload for ONE image (the browser uploads straight to Cloudinary)
adminRouter.post(
  '/uploads/sign',
  validate({ body: z.object({ folder: z.enum(UPLOAD_FOLDERS) }).strict() }),
  (req, res) => ok(res, signUpload(req.valid.body.folder))
);

// Activity log (Admins page) — super admins only. Shape the admin page uses.
adminRouter.get(
  '/audit-logs',
  authorize('super_admin'),
  validate({ query: z.object({ limit: z.coerce.number().int().min(1).max(200).default(50) }).strict() }),
  catchAsync(async (req, res) => {
    const logs = await AuditLog.find().sort({ at: -1 }).limit(req.valid.query.limit);
    ok(res, logs.map((l) => ({ id: String(l._id), actor: l.adminName || 'System', action: l.action, target: l.summary, at: l.at })));
  })
);
