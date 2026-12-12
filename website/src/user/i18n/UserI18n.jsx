'use client';

import { createI18nProvider } from '@/shared/i18n/createI18n';
import TEXT from '@text'; // website/website-all-text.js — every website text (English + Bangla)

// Website language (saved in this browser). Admin has its own choice.
const UserI18n = createI18nProvider('sb_lang', TEXT);
export default UserI18n;
