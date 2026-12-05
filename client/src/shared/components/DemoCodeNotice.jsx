'use client';

import { useSyncExternalStore } from 'react';
import { demoCode, DEMO_CODE_EVENT } from '@/shared/lib/demoOtp';
import { useT } from '@/shared/i18n/createI18n';

// DEMO ONLY: no email service yet, so show the code on screen.
// With the real API demoCode() returns null and this renders nothing.
export default function DemoCodeNotice({ purpose, email, tone = 'dark' }) {
  const t = useT();
  const code = useSyncExternalStore(
    (cb) => {
      window.addEventListener(DEMO_CODE_EVENT, cb);
      return () => window.removeEventListener(DEMO_CODE_EVENT, cb);
    },
    () => demoCode(purpose, email),
    () => null
  );

  if (!code) return null;
  return (
    <p className={tone === 'light' ? 'rounded-lg border border-dashed border-amber-400 bg-amber-50 px-4 py-3 text-sm text-slate-700' : 'rounded-lg border border-dashed border-acc/50 bg-acc/10 px-4 py-3 text-sm'}>
      <span className={`font-semibold ${tone === 'light' ? 'text-amber-800' : 'text-acc'}`}>{t('Demo mode:')}</span> {t('email sending isn’t connected yet. Your code is')}{' '}
      <span className={`font-mono text-base font-bold tracking-[.2em] ${tone === 'light' ? 'text-slate-900' : 'text-ink'}`}>{code}</span>
    </p>
  );
}
