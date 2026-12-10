'use client';

import LanguageSwitch from '@/shared/components/LanguageSwitch';
import BrandMark from '@/shared/components/BrandMark';
import { useT } from '@/shared/i18n/createI18n';

// Admin sign-in pages: centered card on a light background, language switch top-right
export default function AuthFrame({ children }) {
  const t = useT();
  return (
    <main className="relative flex min-h-svh flex-col items-center justify-center px-4 py-10">
      {/* wrapper does the positioning: LanguageSwitch is always `relative` itself */}
      <div className="absolute top-4 right-4">
        <LanguageSwitch tone="light" />
      </div>
      <div className="mb-6 flex items-center gap-2.5">
        <BrandMark size={30} className="shrink-0 text-slate-900" />
        <span className="font-bold tracking-[.3em] text-slate-900">STARLINK</span>
        <span className="rounded bg-acc px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-accink uppercase">{t('Admin')}</span>
      </div>
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">{children}</div>
      <p className="mt-6 max-w-md text-center text-xs text-slate-500">{t('Authorized staff only. Sign-in activity is recorded.')}</p>
    </main>
  );
}
