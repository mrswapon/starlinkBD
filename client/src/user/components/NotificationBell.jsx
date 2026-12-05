'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { useMyNotifications, markNotificationsRead, ORDER_NOTICE } from '@/shared/services/notificationService';
import { cn } from '@/shared/utils/cn';
import { useI18n } from '@/shared/i18n/createI18n';

const TONE = {
  pending: 'bg-white/10 text-white',
  confirmed: 'bg-sky-400/15 text-sky-300',
  completed: 'bg-emerald-400/15 text-emerald-300',
  cancelled: 'bg-red-400/15 text-red-300',
};
const ICON = {
  pending: <path d="M12 8v4l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z" />,
  confirmed: <path d="M5 12l5 5L20 7" />,
  completed: <><path d="M22 11.1V12a10 10 0 1 1-5.9-9.1" /><path d="M22 4L12 14l-3-3" /></>,
  cancelled: <path d="M18 6L6 18M6 6l12 12" />,
};

// "just now", "5 min ago", "3 h ago", "2 d ago", then a date
function timeAgo(iso, t, lang) {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return t('just now');
  if (s < 3600) return t('{n} min ago', { n: Math.floor(s / 60) });
  if (s < 86400) return t('{n} h ago', { n: Math.floor(s / 3600) });
  if (s < 7 * 86400) return t('{n} d ago', { n: Math.floor(s / 86400) });
  return new Date(iso).toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-GB', { day: 'numeric', month: 'short' });
}

// Website bell (signed-in customers): order received / confirmed / completed / cancelled
export default function NotificationBell({ email }) {
  const { lang, t } = useI18n();
  const { items, unread, customerId } = useMyNotifications(email);
  const [open, setOpen] = useState(false);
  // what was unread when the list opened (keeps the highlight while open)
  const [unreadIds, setUnreadIds] = useState([]);
  const box = useRef(null);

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
    if (!open) {
      setUnreadIds(items.filter((n) => !n.readAt).map((n) => n.id));
      if (unread) markNotificationsRead(customerId);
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
        aria-label={unread ? t('Notifications, {n} new', { n: unread }) : t('Notifications')}
        className="relative inline-flex h-11 w-11 items-center justify-center rounded-full hover:bg-white/15"
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0" />
        </svg>
        {unread > 0 && (
          <span className="absolute top-1.5 right-1.5 min-w-[18px] animate-[pulse_2s_ease-in-out_infinite] rounded-full bg-acc px-1 text-center text-[11px] leading-[18px] font-bold text-accink">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 z-50 mt-2 w-[min(360px,calc(100vw-24px))] overflow-hidden rounded-2xl border border-line bg-card text-ink shadow-[0_24px_60px_rgba(0,0,0,.5)] max-[860px]:fixed max-[860px]:right-3 max-[860px]:top-[calc(64px+env(safe-area-inset-top,0px))]">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <p className="font-semibold">{t('Notifications')}</p>
            <Link href="/orders" onClick={() => setOpen(false)} className="text-sm font-medium text-acc hover:underline">{t('My orders')}</Link>
          </div>
          {items.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-mute">{t('No notifications yet. We’ll let you know here when your order is confirmed or completed.')}</p>
          ) : (
            <ul className="max-h-[60vh] divide-y divide-line overflow-y-auto">
              {items.slice(0, 20).map((n) => {
                const notice = ORDER_NOTICE[n.status] ?? ORDER_NOTICE.pending;
                const isNew = unreadIds.includes(n.id);
                return (
                  <li key={n.id}>
                    <Link href={`/orders/${n.orderId}`} onClick={() => setOpen(false)} className={cn('flex gap-3 px-4 py-3 hover:bg-white/5', isNew && 'bg-acc/5')}>
                      <span className={cn('mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full', TONE[n.status])}>
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{ICON[n.status]}</svg>
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-start justify-between gap-2">
                          <span className="font-semibold">{t(notice.title, { no: n.orderNo })}</span>
                          <span className="shrink-0 pt-0.5 text-xs text-mute">{timeAgo(n.createdAt, t, lang)}</span>
                        </span>
                        <span className="mt-0.5 block text-sm text-mute">
                          {n.status === 'cancelled' && n.reason ? t('Reason: {reason}', { reason: t(n.reason) }) : t(notice.text)}
                        </span>
                      </span>
                      {isNew && <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-acc" aria-label={t('New')} />}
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
