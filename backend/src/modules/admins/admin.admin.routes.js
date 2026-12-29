// Admin: /api/v1/admin/admins — super admins only (checked where it is mounted).
// Accepting an invite has no sign-in, so it lives in admin-auth: /admin/auth/invites/:token.
import { Router } from 'express';
import * as admin from './admin.controller.js';

export const adminAdminRoutes = Router();

adminAdminRoutes.get('/', admin.list);
adminAdminRoutes.post('/', admin.invite);
adminAdminRoutes.post('/:id/resend-invite', admin.resendInvite);
adminAdminRoutes.patch('/:id', admin.update);
