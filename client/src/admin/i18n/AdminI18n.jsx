'use client';

import { createI18nProvider } from '@/shared/i18n/createI18n';
import { ADMIN_BN } from './index';

// Admin panel language (saved in this browser, separate from the website)
const AdminI18n = createI18nProvider('sb_admin_lang', ADMIN_BN);
export default AdminI18n;
