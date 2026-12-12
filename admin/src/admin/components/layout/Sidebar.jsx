'use client';

import Link from 'next/link';
import BrandMark from '@/shared/components/BrandMark';
import { usePathname } from 'next/navigation';
import Icon from '@/admin/components/ui/Icon';
import { adminNav } from '@/admin/config/nav';
import { useAdminBase } from '@/admin/context/AdminPathContext';
import { useAdminAuth } from '@/admin/auth/useAdminAuth';
import { useOpsCounts } from '@/shared/services/opsService';
import { cn } from '@/shared/utils/cn';
import { useT } from '@/shared/i18n/createI18n';

// Fixed on lg+, slide-in drawer below that
export default function Sidebar({ open, onClose }) {
  const pathname = usePathname();
  const base = useAdminBase();
  const { admin } = useAdminAuth();
  const counts = useOpsCounts();
  const t = useT();
  const badges = counts.ready ? { '/orders': [counts.pendingOrders, 'pending'], '/requests': [counts.openRequests, 'open'] } : {};

  const isActive = (item) => {
    const href = base + item.href;
    return item.exact ? pathname === href || pathname === `${href}/` : pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <>
      {open && <div className="fixed inset-0 z-40 animate-[fade-in_.15s_ease-out] bg-slate-900/50 lg:hidden" onClick={onClose} aria-hidden="true" />}

      <aside
        id="admin-sidebar"
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex w-72 flex-col bg-band text-slate-300 transition-transform duration-200 lg:w-64 lg:translate-x-0',
          open ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <div className="flex h-16 shrink-0 items-center justify-between px-5">
          <Link href={base || '/'} onClick={onClose} className="flex items-center gap-2.5">
            <BrandMark size={28} className="shrink-0 text-white" />
            <span className="font-bold tracking-[.3em] text-white">STARLINK</span>
            <span className="rounded bg-acc px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-accink uppercase">{t('Admin')}</span>
          </Link>
          <button type="button" onClick={onClose} aria-label={t('Close menu')} className="inline-flex h-9 w-9 items-center justify-center rounded-lg hover:bg-white/10 lg:hidden">
            <Icon name="close" size={18} />
          </button>
        </div>

        <nav aria-label={t('Admin')} className="flex-1 overflow-y-auto px-3 pb-4">
          {adminNav.map((group) => {
            const items = group.items.filter((i) => !i.roles || (admin && i.roles.includes(admin.role)));
            if (!items.length) return null;
            return (
              <div key={group.group} className="mt-5 first:mt-2">
                <p className="mb-1.5 px-3 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">{t(group.group)}</p>
                <ul className="space-y-0.5">
                  {items.map((item) => {
                    const active = isActive(item);
                    return (
                      <li key={item.label}>
                        <Link
                          href={base + item.href || '/'}
                          onClick={onClose}
                          aria-current={active ? 'page' : undefined}
                          className={cn(
                            'relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                            active ? 'bg-white/10 text-white' : 'hover:bg-white/5 hover:text-white'
                          )}
                        >
                          {active && <span className="absolute inset-y-2 left-0 w-1 rounded-r bg-acc" aria-hidden="true" />}
                          <Icon name={item.icon} size={18} className={active ? 'text-acc' : 'text-slate-400'} />
                          {t(item.label)}
                          {badges[item.href]?.[0] > 0 && (
                            <span className="ml-auto rounded-full bg-acc px-2 py-0.5 text-[11px] font-bold text-accink" aria-label={`${badges[item.href][0]} ${t(badges[item.href][1])}`}>
                              {badges[item.href][0]}
                            </span>
                          )}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-3">
          <a href="/" target="_blank" rel="noopener" className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium hover:bg-white/5 hover:text-white">
            <Icon name="external" size={18} className="text-slate-400" />
            {t('View website')}
          </a>
        </div>
      </aside>
    </>
  );
}
