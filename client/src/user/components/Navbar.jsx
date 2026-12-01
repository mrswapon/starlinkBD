'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { userNav, authNav } from '@/user/config/nav';
import { cn } from '@/shared/utils/cn';

// Fixed "floating" header with a frosted-glass background: content scrolling
// underneath shows through blurred. Gets a bit more solid once you scroll.
// ≤ 860px: links + auth buttons move into a hamburger menu.
export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const isHome = usePathname() === '/';

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const glassy = scrolled || open || !isHome;

  return (
    <>
      <header
        className={cn(
          'fixed inset-x-0 top-0 z-50 pt-[env(safe-area-inset-top,0px)] text-white transition-[background-color,border-color,box-shadow] duration-300',
          'border-b backdrop-blur-xl backdrop-saturate-150',
          glassy
            ? 'border-white/10 bg-bg/55 shadow-[0_8px_30px_rgba(0,0,0,.25)]'
            : 'border-transparent bg-bg/10'
        )}
      >
        <div className="flex h-[72px] items-center gap-6 px-[clamp(18px,4vw,52px)]">
          <Link href="/" className="shrink-0 text-[1.25rem] font-bold tracking-[.38em]">
            STARLINK
            <span className="ml-2.5 hidden font-bn text-[.85rem] tracking-normal opacity-85 min-[861px]:inline">বাংলাদেশ</span>
          </Link>

          <nav aria-label="Main" className="hidden flex-1 gap-1.5 min-[861px]:flex">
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

          <div className="ml-auto hidden items-center gap-2 min-[861px]:flex">
            <Link href={authNav.signIn.href} className="rounded-lg px-3.5 py-2 font-medium whitespace-nowrap hover:bg-white/20">
              {authNav.signIn.label}
            </Link>
            <Link
              href={authNav.register.href}
              className="rounded-lg bg-acc px-4 py-2 font-semibold whitespace-nowrap text-accink hover:brightness-[.94]"
            >
              {authNav.register.label}
            </Link>
          </div>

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
          <nav id="mobile-nav" aria-label="Mobile" className="border-t border-white/10 px-[clamp(18px,4vw,52px)] pt-2 pb-5 min-[861px]:hidden">
            {userNav.map((item) => (
              <Link key={item.label} href={item.href} onClick={() => setOpen(false)} className="block py-3 font-medium">
                {item.label}
              </Link>
            ))}
            <div className="mt-3 grid grid-cols-2 gap-3">
              <Link
                href={authNav.signIn.href}
                onClick={() => setOpen(false)}
                className="rounded-lg border border-white/30 py-3 text-center font-medium hover:bg-white/10"
              >
                {authNav.signIn.label}
              </Link>
              <Link
                href={authNav.register.href}
                onClick={() => setOpen(false)}
                className="rounded-lg bg-acc py-3 text-center font-semibold text-accink"
              >
                {authNav.register.label}
              </Link>
            </div>
          </nav>
        )}
      </header>

      {/* Home: header floats over the hero. Other pages: reserve its height. */}
      {!isHome && <div aria-hidden="true" className="h-[calc(72px+env(safe-area-inset-top,0px))]" />}
    </>
  );
}
