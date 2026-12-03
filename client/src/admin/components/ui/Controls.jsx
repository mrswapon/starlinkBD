'use client';

import { useEffect, useId, useState } from 'react';
import Icon from './Icon';
import Button from './Button';
import { inputClass } from './Field';
import { cn } from '@/shared/utils/cn';
import { useT } from '@/shared/i18n/createI18n';

// On/off switch with label + description
export function Toggle({ id, label, description, checked, onChange, disabled }) {
  const auto = useId();
  const fieldId = id ?? auto;
  return (
    <div className="flex items-start justify-between gap-4">
      <div>
        <label htmlFor={fieldId} className="text-sm font-medium text-slate-700">{label}</label>
        {description && <p className="mt-0.5 text-sm text-slate-500">{description}</p>}
      </div>
      <button
        id={fieldId}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn('relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors disabled:opacity-50', checked ? 'bg-amber-500' : 'bg-slate-300')}
      >
        <span className={cn('inline-block h-5 w-5 rounded-full bg-white shadow transition-transform', checked ? 'translate-x-5' : 'translate-x-0.5')} />
      </button>
    </div>
  );
}

// Editable list of short texts (highlights, features)
export function ListEditor({ id, label, hint, items, onChange, placeholder, max = 12 }) {
  const t = useT();
  const [draft, setDraft] = useState('');
  const [note, setNote] = useState('');
  const add = () => {
    const v = draft.trim();
    if (!v || items.length >= max) return;
    if (items.some((i) => i.toLowerCase() === v.toLowerCase())) return setNote(t('That’s already in the list.'));
    onChange([...items, v]);
    setDraft('');
  };
  const move = (i, dir) => {
    const next = [...items];
    [next[i], next[i + dir]] = [next[i + dir], next[i]];
    onChange(next);
  };
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-slate-700">{label}</label>
      {items.length > 0 && (
        <ul className="mb-2 divide-y divide-slate-100 rounded-lg border border-slate-200">
          {items.map((item, i) => (
            <li key={item} className="flex items-center gap-2 px-3 py-2 text-sm">
              <span className="min-w-0 flex-1 break-words text-slate-800">{item}</span>
              <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label={t('Move “{item}” up', { item })} className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:invisible">
                <Icon name="chevronDown" size={16} className="rotate-180" />
              </button>
              <button type="button" onClick={() => move(i, 1)} disabled={i === items.length - 1} aria-label={t('Move “{item}” down', { item })} className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:invisible">
                <Icon name="chevronDown" size={16} />
              </button>
              <button type="button" onClick={() => onChange(items.filter((_, j) => j !== i))} aria-label={t('Remove “{item}”', { item })} className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600">
                <Icon name="close" size={16} />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex gap-2">
        <input
          id={id}
          value={draft}
          onChange={(e) => {
            setDraft(e.target.value);
            setNote('');
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              add();
            }
          }}
          placeholder={items.length >= max ? t('Maximum {max} items', { max }) : placeholder ?? t('Add an item')}
          disabled={items.length >= max}
          className={inputClass()}
        />
        <Button variant="secondary" onClick={add} disabled={!draft.trim() || items.length >= max}>{t('Add')}</Button>
      </div>
      {note ? <p className="mt-1.5 text-sm text-amber-700">{note}</p> : hint && <p className="mt-1.5 text-sm text-slate-500">{hint}</p>}
    </div>
  );
}

// Search box with icon + clear button
export function SearchInput({ value, onChange, placeholder, label, className }) {
  const t = useT();
  return (
    <div className={cn('relative', className)}>
      <Icon name="search" size={18} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400" />
      <input
        type="search"
        aria-label={label ?? t('Search')}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder ?? t('Search…')}
        className={cn(inputClass(), 'pl-10 [&::-webkit-search-cancel-button]:hidden')}
      />
      {value && (
        <button type="button" onClick={() => onChange('')} aria-label={t('Clear search')} className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-700">
          <Icon name="close" size={16} />
        </button>
      )}
    </div>
  );
}

// Warn before closing the tab with unsaved changes
export function useUnsavedChanges(dirty) {
  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [dirty]);
}

// Up / down buttons for ordering rows
export function MoveButtons({ label, onUp, onDown, first, last }) {
  const t = useT();
  return (
    <span className="inline-flex">
      <button type="button" onClick={onUp} disabled={first} aria-label={t('Move {label} up', { label })} className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800 disabled:opacity-30">
        <Icon name="chevronDown" size={16} className="rotate-180" />
      </button>
      <button type="button" onClick={onDown} disabled={last} aria-label={t('Move {label} down', { label })} className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800 disabled:opacity-30">
        <Icon name="chevronDown" size={16} />
      </button>
    </span>
  );
}
