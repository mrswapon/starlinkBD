'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import Icon from '@/admin/components/ui/Icon';
import { useAdminAuth } from '@/admin/auth/useAdminAuth';
import { useAdminHref } from '@/admin/context/AdminPathContext';
import { useAlerts, useAlertsSeen, markAlertsSeen, ALERT_TYPES } from '@/shared/services/alertService';
import { useDates } from '@/admin/config/statuses';
import { cn } from '@/shared/utils/cn';
import { useT } from '@/shared/i18n/createI18n';

// Topbar bell: new orders, support requests and price checks.
// Unread = newer than the last time this admin opened the list.
export default function AlertBell() {
  const t = useT();
  const href = useAdminHref();
  const { admin, hasRole } = useAdminAuth();
  const { alerts, ready } = useAlerts(12);
  const seen = useAlertsSeen(admin?.id);
  const { ago } = useDates();
  const [open, setOpen] = useState(false);
  // what was unread when the list opened (keeps the highlight while it's open)
  const [seenWhenOpened, setSeenWhenOpened] = useState('');
  const box = useRef(null);
  const unread = ready ? alerts.filter((a) => a.createdAt > seen).length : 0;

  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => {
      if (e.type === 'keydown' ? e.key === 'Escape' : !box.current?.contains(e.target)) setOpen(false);
    };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('keydown', close);
    };
  }, [open]);

  function toggle() {
    // opening marks everything as read; the highlight stays for this view
    if (!open) {
      setSeenWhenOpened(seen);
      markAlertsSeen(admin?.id);
    }
    setOpen((o) => !o);
  }

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        onClick={toggle}
        aria-expanded={open}
        aria-haspopup="true"
        aria-label={unread ? t('Alerts, {n} new', { n: unread }) : t('Alerts')}
        className="relative inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100"
      >
        <Icon name="bell" size={20} />
        {unread > 0 && (
          <span className="absolute top-1 right-1 min-w-[18px] rounded-full bg-red-600 px-1 text-center text-[11px] leading-[18px] font-bold text-white">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 z-50 mt-2 w-[min(360px,calc(100vw-24px))] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
          <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
            <p className="font-semibold text-slate-900">{t('Alerts')}</p>
            {hasRole('super_admin') && (
              <Link href={href('/alerts')} onClick={() => setOpen(false)} className="text-sm font-medium text-amber-700 hover:underline">{t('Alert settings')}</Link>
            )}
          </div>
          {alerts.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-slate-500">{t('No alerts yet. New orders, requests and price checks appear here.')}</p>
          ) : (
            <ul className="max-h-[60vh] divide-y divide-slate-100 overflow-y-auto">
              {alerts.map((a) => {
                const isNew = a.createdAt > seenWhenOpened;
                return (
                  <li key={a.id}>
                    <Link href={href(a.href)} onClick={() => setOpen(false)} className={cn('flex gap-3 px-4 py-3 hover:bg-slate-50', isNew && 'bg-amber-50/60')}>
                      <span className={cn('mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg', isNew ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-500')}>
                        <Icon name={ALERT_TYPES[a.type]?.icon ?? 'info'} size={18} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold tracking-wide text-slate-500 uppercase">{t(ALERT_TYPES[a.type]?.label ?? 'Alert')}</span>
                          <span className="shrink-0 text-xs text-slate-400">{ago(a.createdAt)}</span>
                        </span>
                        <span className="block truncate font-medium text-slate-900">{a.title}</span>
                        <span className="block truncate text-sm text-slate-500">{a.detail}</span>
                      </span>
                      {isNew && <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-red-500" aria-label={t('New')} />}
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
