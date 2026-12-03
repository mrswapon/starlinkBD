'use client';

import { useEffect, useId, useRef, useState } from 'react';
import Button from './Button';
import Icon from './Icon';
import { useT } from '@/shared/i18n/createI18n';

// Accessible dialog: Esc / overlay closes, focus moves inside, page scroll locked.
export function Modal({ open, onClose, title, description, children, footer, size = 'md' }) {
  const panel = useRef(null);
  const titleId = useId();
  const t = useT();
  // Latest onClose without re-running the effect (parents often pass a new function each render)
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });

  useEffect(() => {
    if (!open) return;
    const prevFocus = document.activeElement;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => e.key === 'Escape' && closeRef.current?.();
    window.addEventListener('keydown', onKey);
    (panel.current?.querySelector('[data-autofocus]') ?? panel.current?.querySelector('input, select, textarea') ?? panel.current?.querySelector('button'))?.focus();
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
      prevFocus?.focus?.();
    };
  }, [open]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center p-0 sm:items-center sm:p-4">
      <div className="absolute inset-0 animate-[fade-in_.15s_ease-out] bg-slate-900/50 backdrop-blur-[2px]" onClick={onClose} />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`relative w-full animate-[fade-in_.15s_ease-out] rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl ${size === 'sm' ? 'sm:max-w-md' : size === 'lg' ? 'sm:max-w-3xl' : 'sm:max-w-lg'}`}
      >
        <div className="flex items-start justify-between gap-4 px-5 pt-5">
          <div>
            <h2 id={titleId} className="text-lg font-semibold text-slate-900">{title}</h2>
            {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
          </div>
          <button type="button" onClick={onClose} aria-label={t('Close')} className="-m-1 inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100">
            <Icon name="close" size={18} />
          </button>
        </div>
        {children && <div className="max-h-[65svh] overflow-y-auto px-5 pt-4 pb-1">{children}</div>}
        {footer && <div className="mt-5 flex flex-col-reverse gap-2 border-t border-slate-200 px-5 py-4 sm:flex-row sm:justify-end">{footer}</div>}
      </div>
    </div>
  );
}

// "Are you sure?" dialog. onConfirm may be async — the button shows a spinner.
export function ConfirmDialog({ open, onClose, onConfirm, title, message, confirmLabel, cancelLabel, tone = 'danger' }) {
  const t = useT();
  const [busy, setBusy] = useState(false);
  async function confirm() {
    setBusy(true);
    try {
      await onConfirm();
      onClose();
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal
      open={open}
      onClose={busy ? undefined : onClose}
      title={title}
      description={message}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy} data-autofocus>{cancelLabel ?? t('Cancel')}</Button>
          <Button variant={tone === 'danger' ? 'danger' : 'primary'} onClick={confirm} loading={busy}>{confirmLabel ?? t('Confirm')}</Button>
        </>
      }
    />
  );
}
