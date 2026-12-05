'use client';

import { useState } from 'react';
import Icon from './Icon';
import { cn } from '@/shared/utils/cn';
import { useT } from '@/shared/i18n/createI18n';

export function inputClass(error) {
  return cn(
    'block w-full rounded-lg border bg-white px-3.5 py-2.5 text-slate-900 shadow-sm transition-colors placeholder:text-slate-400 focus:ring-2 focus:outline-none disabled:bg-slate-100 disabled:text-slate-500',
    error ? 'border-red-400 focus:border-red-500 focus:ring-red-200' : 'border-slate-300 focus:border-amber-500 focus:ring-amber-200'
  );
}

// Label + control + hint/error. Pass the control as children, or use <Input>/<Select>/<Textarea>.
export function Field({ id, label, hint, error, required, aside, className, children }) {
  return (
    <div className={className}>
      {label && (
        <div className="mb-1.5 flex items-baseline justify-between gap-3">
          <label htmlFor={id} className="text-sm font-medium text-slate-700">
            {label} {required && <span className="text-red-500" aria-hidden="true">*</span>}
          </label>
          {aside}
        </div>
      )}
      {children}
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-sm text-red-600">{error}</p>
      ) : (
        hint && <p id={`${id}-hint`} className="mt-1.5 text-sm text-slate-500">{hint}</p>
      )}
    </div>
  );
}

const described = (id, error, hint) => (error ? `${id}-error` : hint ? `${id}-hint` : undefined);

export function Input({ id, label, hint, error, required, aside, className, ...props }) {
  return (
    <Field id={id} label={label} hint={hint} error={error} required={required} aside={aside} className={className}>
      <input id={id} required={required} aria-invalid={!!error} aria-describedby={described(id, error, hint)} className={inputClass(error)} {...props} />
    </Field>
  );
}

export function Textarea({ id, label, hint, error, required, className, rows = 4, ...props }) {
  return (
    <Field id={id} label={label} hint={hint} error={error} required={required} className={className}>
      <textarea id={id} rows={rows} required={required} aria-invalid={!!error} aria-describedby={described(id, error, hint)} className={cn(inputClass(error), 'resize-y')} {...props} />
    </Field>
  );
}

export function Select({ id, label, hint, error, required, className, options = [], placeholder, ...props }) {
  return (
    <Field id={id} label={label} hint={hint} error={error} required={required} className={className}>
      <div className="relative">
        <select id={id} required={required} aria-invalid={!!error} aria-describedby={described(id, error, hint)} className={cn(inputClass(error), 'appearance-none pr-10')} {...props}>
          {placeholder && <option value="">{placeholder}</option>}
          {options.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
        <Icon name="chevronDown" size={16} className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-slate-500" />
      </div>
    </Field>
  );
}

export function PasswordInput({ id, label, hint, error, required, aside, className, ...props }) {
  const [show, setShow] = useState(false);
  const t = useT();
  return (
    <Field id={id} label={label} hint={hint} error={error} required={required} aside={aside} className={className}>
      <div className="relative">
        <input
          id={id}
          type={show ? 'text' : 'password'}
          required={required}
          aria-invalid={!!error}
          aria-describedby={described(id, error, hint)}
          className={cn(inputClass(error), 'pr-12')}
          {...props}
        />
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          aria-label={show ? t('Hide password') : t('Show password')}
          className="absolute top-1/2 right-1 inline-flex h-9 w-10 -translate-y-1/2 items-center justify-center rounded-md text-slate-500 hover:text-slate-800"
        >
          <Icon name={show ? 'eyeOff' : 'eye'} size={18} />
        </button>
      </div>
    </Field>
  );
}
