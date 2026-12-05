'use client';

import { useT } from '@/shared/i18n/createI18n';
import { cn } from '@/shared/utils/cn';

// "English | বাংলা" switch for editing a text in one language at a time.
// Bangla fields are optional: empty = the English text is shown on the website.
export default function LangTabs({ value, onChange, className, bnFilled }) {
  const t = useT();
  const tabs = [
    { code: 'en', label: 'English' },
    { code: 'bn', label: 'বাংলা' },
  ];
  return (
    <div role="tablist" aria-label={t('Content language')} className={cn('inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5', className)}>
      {tabs.map((tab) => (
        <button
          key={tab.code}
          type="button"
          role="tab"
          aria-selected={value === tab.code}
          onClick={() => onChange(tab.code)}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-semibold transition-colors',
            value === tab.code ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800',
            tab.code === 'bn' && 'font-bn'
          )}
        >
          {tab.code === 'en' ? t('English') : tab.label}
          {tab.code === 'bn' && bnFilled === false && <span className="h-1.5 w-1.5 rounded-full bg-amber-500" title={t('Not translated yet')} aria-hidden="true" />}
        </button>
      ))}
    </div>
  );
}
