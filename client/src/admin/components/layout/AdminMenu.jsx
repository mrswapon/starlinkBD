'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Icon from '@/admin/components/ui/Icon';
import { useAdminAuth, ROLE_LABELS } from '@/admin/auth/useAdminAuth';
import { useAdminHref } from '@/admin/context/AdminPathContext';
import { initials } from '@/shared/utils/initials';
import { useT } from '@/shared/i18n/createI18n';

// Topbar: avatar + name + role, dropdown with My account / Sign out
export default function AdminMenu() {
  const { admin, logout } = useAdminAuth();
  const href = useAdminHref();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const t = useT();
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e) => !ref.current?.contains(e.target) && setOpen(false);
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  if (!admin) return null;

  async function signOut() {
    setOpen(false);
    await logout();
    router.replace(href('/login'));
  }

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="flex items-center gap-2.5 rounded-lg py-1.5 pr-2 pl-1.5 hover:bg-slate-100"
      >
        <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-slate-900 text-sm font-bold text-white">{initials(admin.name)}</span>
        <span className="hidden text-left leading-tight sm:block">
          <span className="block text-sm font-semibold text-slate-900">{admin.name}</span>
          <span className="block text-xs text-slate-500">{t(ROLE_LABELS[admin.role])}</span>
        </span>
        <Icon name="chevronDown" size={16} className="text-slate-500" />
      </button>

      {open && (
        <div role="menu" className="absolute top-[calc(100%+8px)] right-0 z-50 w-64 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
          <div className="border-b border-slate-200 p-4">
            <p className="truncate font-semibold text-slate-900">{admin.name}</p>
            <p className="truncate text-sm text-slate-500">{admin.email}</p>
          </div>
          <div className="p-1.5">
            <Link role="menuitem" href={href('/account')} onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-slate-700 hover:bg-slate-100">
              <Icon name="user" size={18} /> {t('My account')}
            </Link>
            <button role="menuitem" type="button" onClick={signOut} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm text-red-600 hover:bg-red-50">
              <Icon name="logout" size={18} /> {t('Sign out')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
