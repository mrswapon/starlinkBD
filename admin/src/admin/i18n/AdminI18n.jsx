'use client';

import { createI18nProvider } from '@/shared/i18n/createI18n';
import TEXT from '@text'; // admin/admin-all-text.js — every admin dashboard text (English + Bangla)

// Admin panel language (saved in this browser, separate from the website)
const AdminI18n = createI18nProvider('sb_admin_lang', TEXT);
export default AdminI18n;
