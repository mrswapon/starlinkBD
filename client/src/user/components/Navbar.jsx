'use client';

import Link from 'next/link';
import { useState } from 'react';
import { usePathname } from 'next/navigation';
import { userNav } from '@/user/config/nav';
import { cn } from '@/shared/utils/cn';

// Home: transparent header over the hero (like the reference).
// Other pages: same header on a solid background.
// ≤ 860px: links collapse into a hamburger menu.
export default function Navbar() {
  const [open, setOpen] = useState(false);
  const isHome = usePathname() === '/';

  return (
    <header
      className={cn(
        'z-50 text-white',
        isHome ? 'absolute inset-x-0 top-0' : 'relative border-b border-line bg-band'
      )}
    >
      <div className="flex items-center gap-6 px-[clamp(18px,4vw,52px)] py-[22px]">
        <Link href="/" className="text-[1.25rem] font-bold tracking-[.38em]">
          STARLINK
          <span className="ml-2.5 hidden font-bn text-[.85rem] tracking-normal opacity-85 min-[861px]:inline">বাংলাদেশ</span>
        </Link>

        <nav aria-label="Main" className="hidden flex-1 gap-1.5 overflow-x-auto min-[861px]:flex">
          {userNav.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              className={cn('rounded-lg px-3.5 py-2 font-medium whitespace-nowrap hover:bg-white/20', item.active && 'bg-white/20')}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <button
          type="button"
          className="ml-auto inline-flex h-11 w-11 items-center justify-center rounded-lg hover:bg-white/20 min-[861px]:hidden"
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
          aria-controls="mobile-nav"
          onClick={() => setOpen((v) => !v)}
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
          </svg>
        </button>
      </div>

      {open && (
        <nav id="mobile-nav" aria-label="Mobile" className="border-t border-line bg-bg/95 px-[clamp(18px,4vw,52px)] py-2 backdrop-blur min-[861px]:hidden">
          {userNav.map((item) => (
            <Link key={item.label} href={item.href} onClick={() => setOpen(false)} className="block py-3 font-medium">
              {item.label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}
