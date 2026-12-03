'use client';

import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import Icon from './Icon';
import { cn } from '@/shared/utils/cn';
import { useT } from '@/shared/i18n/createI18n';

// toast({ title, description, tone: 'success' | 'error' | 'info' })
const ToastContext = createContext(() => {});

const TONES = {
  success: ['text-green-600', 'check'],
  error: ['text-red-600', 'alert'],
  info: ['text-blue-600', 'info'],
};

export function ToastProvider({ children }) {
  const t = useT();
  const [toasts, setToasts] = useState([]);
  const nextId = useRef(0);

  const dismiss = useCallback((id) => setToasts((t) => t.filter((x) => x.id !== id)), []);

  const toast = useCallback(
    ({ title, description, tone = 'success', duration = 4000 }) => {
      const id = ++nextId.current;
      setToasts((t) => [...t.slice(-3), { id, title, description, tone }]);
      setTimeout(() => dismiss(id), duration);
    },
    [dismiss]
  );

  const value = useMemo(() => toast, [toast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-0 z-[90] flex flex-col items-center gap-2 p-4 sm:items-end">
        {toasts.map((item) => {
          const [color, icon] = TONES[item.tone] ?? TONES.info;
          return (
            <div key={item.id} role="status" className="pointer-events-auto flex w-full max-w-sm animate-[fade-in_.2s_ease-out] gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-lg">
              <Icon name={icon} size={20} className={cn('mt-0.5 shrink-0', color)} />
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-slate-900">{t(item.title)}</p>
                {item.description && <p className="mt-0.5 text-sm text-slate-500">{t(item.description)}</p>}
              </div>
              <button type="button" onClick={() => dismiss(item.id)} aria-label={t('Dismiss')} className="-m-1 h-8 w-8 shrink-0 rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-600">
                <Icon name="close" size={16} className="mx-auto" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
