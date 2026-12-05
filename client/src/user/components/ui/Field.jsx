'use client';

import { useState } from 'react';
import { cn } from '@/shared/utils/cn';
import { useT } from '@/shared/i18n/createI18n';

// Label + control + error message. label and error are English keys (translated here).
export function Field({ id, label, error, className, aside, children }) {
  const t = useT();
  return (
    <div className={className}>
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="block text-sm font-medium">{t(label)}</label>
        {aside}
      </div>
      {children}
      {error && <p id={`${id}-error`} className="mt-1.5 text-sm text-red-400">{t(error)}</p>}
    </div>
  );
}

export function inputClass(error) {
  return cn(
    'block w-full rounded-lg border bg-bg/60 px-4 py-3 text-ink placeholder:text-mute/70 transition-colors focus:outline-none',
    error ? 'border-red-400/70 focus:border-red-400' : 'border-line focus:border-acc'
  );
}

// Password input with show/hide toggle
export function PasswordInput({ id, error, ...props }) {
  const [show, setShow] = useState(false);
  const t = useT();
  return (
    <div className="relative">
      <input
        id={id}
        type={show ? 'text' : 'password'}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-error` : undefined}
        className={cn(inputClass(error), 'pr-12')}
        {...props}
      />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        aria-label={show ? t('Hide password') : t('Show password')}
        className="absolute top-1/2 right-1.5 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-md text-mute hover:text-ink"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          {show ? (
            <><path d="M17.9 17.9A10.4 10.4 0 0 1 12 20c-7 0-10-8-10-8a18.5 18.5 0 0 1 4.1-5.9M9.9 4.2A9.1 9.1 0 0 1 12 4c7 0 10 8 10 8a18.6 18.6 0 0 1-2.2 3.2M14.1 14.1a3 3 0 1 1-4.2-4.2" /><path d="M2 2l20 20" /></>
          ) : (
            <><path d="M2 12s3-8 10-8 10 8 10 8-3 8-10 8-10-8-10-8z" /><circle cx="12" cy="12" r="3" /></>
          )}
        </svg>
      </button>
    </div>
  );
}
