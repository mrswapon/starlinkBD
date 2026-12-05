'use client';

import { createI18nProvider } from '@/shared/i18n/createI18n';
import { USER_BN } from './index';

// Website language (saved in this browser). Admin has its own choice.
const UserI18n = createI18nProvider('sb_lang', USER_BN);
export default UserI18n;
