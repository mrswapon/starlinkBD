'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { adminNav } from '@/admin/config/nav';
import { useAdminHref } from '@/admin/context/AdminPathContext';
import { cn } from '@/shared/utils/cn';

// Fixed on lg+, slide-in drawer on smaller screens
export default function Sidebar({ open, onClose }) {
  const pathname = usePathname();
  const adminHref = useAdminHref();

  return (
    <>
      {open && <div className="fixed inset-0 z-40 bg-black/40 lg:hidden" onClick={onClose} aria-hidden />}

      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 w-64 bg-gray-900 text-gray-100 transition-transform lg:translate-x-0',
          open ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <div className="flex h-16 items-center px-6 text-lg font-bold">Admin Panel</div>
        <nav className="flex flex-col gap-1 px-3">
          {adminNav.map((item) => {
            const href = adminHref(item.href);
            return (
              <Link
                key={item.label}
                href={href}
                onClick={onClose}
                className={cn('rounded-lg px-3 py-3 text-sm hover:bg-gray-800', pathname === href && 'bg-gray-800 font-semibold')}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </aside>
    </>
  );
}
