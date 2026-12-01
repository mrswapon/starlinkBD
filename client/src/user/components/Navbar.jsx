'use client';

import Link from 'next/link';
import { useState } from 'react';
import { usePathname } from 'next/navigation';
import Container from '@/shared/components/Container';
import { userNav } from '@/user/config/nav';
import { cn } from '@/shared/utils/cn';

// Responsive: full menu from md up, hamburger menu on mobile
export default function Navbar() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 border-b border-gray-200 bg-white/90 backdrop-blur">
      <Container className="flex h-16 items-center justify-between">
        <Link href="/" className="text-lg font-bold">StarlinkBD</Link>

        <nav className="hidden items-center gap-6 md:flex">
          {userNav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn('text-sm hover:text-blue-600', pathname === item.href && 'font-semibold text-blue-600')}
            >
              {item.label}
            </Link>
          ))}
          <Link href="/login" className="rounded-lg bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700">
            Login
          </Link>
        </nav>

        <button
          type="button"
          className="inline-flex h-11 w-11 items-center justify-center rounded-lg md:hidden"
          aria-label="Toggle menu"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          <span className="text-2xl">{open ? '✕' : '☰'}</span>
        </button>
      </Container>

      {open && (
        <nav className="border-t border-gray-200 md:hidden">
          <Container className="flex flex-col py-2">
            {userNav.map((item) => (
              <Link key={item.href} href={item.href} onClick={() => setOpen(false)} className="py-3">
                {item.label}
              </Link>
            ))}
            <Link href="/login" onClick={() => setOpen(false)} className="py-3 font-semibold text-blue-600">
              Login
            </Link>
          </Container>
        </nav>
      )}
    </header>
  );
}
