'use client';

import { useState } from 'react';
import { usePathname } from 'next/navigation';
import Sidebar from './Sidebar';
import AdminMenu from './AdminMenu';
import AlertBell from './AlertBell';
import Icon from '@/admin/components/ui/Icon';
import { titleFor } from '@/admin/config/nav';
import { useAdminBase } from '@/admin/context/AdminPathContext';
import LanguageSwitch from '@/shared/components/LanguageSwitch';
import { useT } from '@/shared/i18n/createI18n';

// Sidebar + topbar frame for every signed-in admin page
export default function AdminShell({ children }) {
  const [open, setOpen] = useState(false);
  const base = useAdminBase();
  const pathname = usePathname();
  const t = useT();
  const title = titleFor(pathname.slice(base.length).replace(/\/$/, ''));

  return (
    <div className="min-h-svh">
      <a href="#admin-main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:shadow">
        {t('Skip to content')}
      </a>
      <Sidebar open={open} onClose={() => setOpen(false)} />

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-slate-200 bg-white/90 px-4 backdrop-blur sm:px-6">
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label={t('Open menu')}
            aria-controls="admin-sidebar"
            aria-expanded={open}
            className="-ml-1 inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100 lg:hidden"
          >
            <Icon name="menu" size={22} />
          </button>
          <p className="min-w-0 flex-1 truncate font-semibold text-slate-900">{t(title)}</p>
          <a href="/" target="_blank" rel="noopener" className="hidden items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 sm:inline-flex">
            <Icon name="external" size={16} /> {t('View site')}
          </a>
          <LanguageSwitch tone="light" />
          <AlertBell />
          <AdminMenu />
        </header>

        <main id="admin-main" className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:py-8">{children}</main>
      </div>
    </div>
  );
}
