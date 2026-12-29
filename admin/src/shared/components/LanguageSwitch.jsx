'use client';

import { useEffect, useRef, useState } from 'react';
import { LANGS, useI18n } from '@/shared/i18n/createI18n';
import { cn } from '@/shared/utils/cn';

// Globe button + small menu: English / বাংলা.
// tone="dark" for the website header, "light" for the admin top bar.
export default function LanguageSwitch({ tone = 'dark', className }) {
  const { lang, setLang, t } = useI18n();
  const [open, setOpen] = useState(false);
  const wrap = useRef(null);
  const current = LANGS.find((l) => l.code === lang) ?? LANGS[0];

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (!wrap.current?.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setOpen(false);
        wrap.current?.querySelector('button')?.focus();
      }
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const dark = tone === 'dark';

  return (
    <div ref={wrap} className={cn('relative', className)}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`${t('Change language')} (${current.label})`}
        title={t('Language')}
        className={cn(
          'inline-flex h-10 items-center gap-1.5 rounded-full px-2.5 text-sm font-semibold transition-colors',
          dark ? 'text-white hover:bg-white/15' : 'text-slate-600 hover:bg-slate-100'
        )}
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
        </svg>
        <span className="font-bn">{current.short}</span>
      </button>

      {open && (
        <div
          role="menu"
          aria-label={t('Language')}
          className={cn(
            'absolute right-0 z-50 mt-2 w-40 overflow-hidden rounded-xl border p-1 shadow-xl',
            dark ? 'border-white/15 bg-[#0e1420]/95 text-white backdrop-blur-xl' : 'border-slate-200 bg-white text-slate-800'
          )}
        >
          {LANGS.map((l) => (
            <button
              key={l.code}
              type="button"
              role="menuitemradio"
              aria-checked={l.code === lang}
              lang={l.code}
              onClick={() => {
                setLang(l.code);
                setOpen(false);
              }}
              className={cn(
                'flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm',
                dark ? 'hover:bg-white/10' : 'hover:bg-slate-100',
                l.code === 'bn' && 'font-bn'
              )}
            >
              {l.label}
              {l.code === lang && (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 6L9 17l-5-5" /></svg>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
