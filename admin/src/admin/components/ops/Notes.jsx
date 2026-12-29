'use client';

import { useState } from 'react';
import Button from '@/admin/components/ui/Button';
import { inputClass } from '@/admin/components/ui/Field';
import { useDates } from '@/admin/config/statuses';
import { cn } from '@/shared/utils/cn';
import { useT } from '@/shared/i18n/createI18n';

// Internal notes (staff only, never shown to customers)
export default function Notes({ notes, onAdd }) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const t = useT();
  const { ago } = useDates();

  async function add(e) {
    e.preventDefault();
    if (!text.trim()) return setError(t('Write a note first.'));
    setBusy(true);
    try {
      await onAdd(text);
      setText('');
    } catch (err) {
      setError(t(err.message));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      {notes.length > 0 ? (
        <ul className="mb-4 space-y-3">
          {[...notes].reverse().map((n) => (
            <li key={n.id} className="rounded-lg bg-slate-50 p-3 text-sm">
              <p className="whitespace-pre-wrap text-slate-800">{n.text}</p>
              <p className="mt-1 text-xs text-slate-500">{n.by} · {ago(n.at)}</p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mb-4 text-sm text-slate-500">{t('No notes yet. Notes are only visible to staff.')}</p>
      )}
      <form onSubmit={add} className="space-y-2">
        <label htmlFor="note" className="sr-only">{t('Add a note')}</label>
        <textarea id="note" rows={2} value={text} onChange={(e) => { setText(e.target.value); setError(''); }} placeholder={t('Add an internal note…')} maxLength={1000} className={cn(inputClass(error), 'resize-y')} />
        {error && <p className="text-sm text-red-600">{error}</p>}
        <Button type="submit" size="sm" variant="secondary" loading={busy}>{t('Add note')}</Button>
      </form>
    </div>
  );
}
