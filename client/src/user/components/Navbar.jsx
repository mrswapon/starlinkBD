'use client';

import Link from 'next/link';
import Image from 'next/image';
import BrandMark from '@/shared/components/BrandMark';
import wordmark from '@/shared/assets/wordmark.png';
import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { userNav } from '@/user/config/nav';
import { useAuth } from '@/user/auth/useAuth';
import Avatar from '@/user/components/ui/Avatar';
import UserMenu from '@/user/components/UserMenu';
import CartButton from '@/user/components/cart/CartButton';
import NotificationBell from '@/user/components/NotificationBell';
import { cn } from '@/shared/utils/cn';
import LanguageSwitch from '@/shared/components/LanguageSwitch';
import { useT } from '@/shared/i18n/createI18n';

// Fixed "floating" header with a frosted-glass background.
// Guest: one "Sign in" button. Signed in: avatar + name with a dropdown.
// ≤ 860px: links + account move into the hamburger menu (avatar stays visible).
export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();
  const isHome = pathname === '/';
  const router = useRouter();
  const { status, user, logout } = useAuth();
  const t = useT();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const glassy = scrolled || open || !isHome;
  const signInHref = pathname === '/' || pathname === '/login' ? '/login' : `/login?next=${encodeURIComponent(pathname)}`;

  async function handleLogout() {
    setOpen(false);
    await logout();
    router.push('/');
  }

  return (
    <>
      <header
        className={cn(
          'fixed inset-x-0 top-0 z-50 pt-[env(safe-area-inset-top,0px)] text-white transition-[background-color,border-color,box-shadow] duration-300',
          'border-b backdrop-blur-xl backdrop-saturate-150',
          glassy ? 'border-white/10 bg-bg/55 shadow-[0_8px_30px_rgba(0,0,0,.25)]' : 'border-transparent bg-bg/10'
        )}
      >
        <div className="flex h-[72px] items-center gap-6 page-x">
          <Link href="/" aria-label="Starlink Bangladesh" className="flex shrink-0 items-center gap-3">
            <BrandMark size={34} className="shrink-0" />
            <Image src={wordmark} alt="" priority className="h-[38px] w-auto" />
          </Link>

          <nav aria-label={t('Main')} className="hidden flex-1 gap-1.5 min-[861px]:flex">
            {userNav.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                aria-current={item.match && pathname.startsWith(item.match) ? 'page' : undefined}
                className={cn('rounded-lg px-3.5 py-2 font-medium whitespace-nowrap hover:bg-white/20', item.match && pathname.startsWith(item.match) && 'bg-white/20')}
              >
                {t(item.label)}
              </Link>
            ))}
          </nav>

          {/* Desktop account area */}
          <div className="ml-auto hidden items-center gap-2 min-[861px]:flex">
            <CartButton />
            <LanguageSwitch />
            {status === 'loading' && <span className="h-10 w-28 animate-pulse rounded-full bg-white/10" aria-hidden="true" />}
            {status === 'guest' && (
              <Link href={signInHref} className="rounded-lg bg-acc px-5 py-2 font-semibold whitespace-nowrap text-accink hover:brightness-[.94]">
                {t('Sign in')}
              </Link>
            )}
            {status === 'authenticated' && <NotificationBell email={user.email} />}
            {status === 'authenticated' && <UserMenu user={user} />}
          </div>

          {/* Mobile: avatar shortcut + hamburger */}
          <div className="ml-auto flex items-center gap-1 min-[861px]:hidden">
            <CartButton />
            <LanguageSwitch />
            {status === 'authenticated' && <NotificationBell email={user.email} />}
            {status === 'authenticated' && (
              <Link href="/profile" aria-label={t('My profile')} className="inline-flex h-11 w-11 items-center justify-center rounded-full">
                <Avatar name={user.name} size={32} />
              </Link>
            )}
            <button
              type="button"
              className="inline-flex h-11 w-11 items-center justify-center rounded-lg hover:bg-white/20"
              aria-label={open ? t('Close menu') : t('Open menu')}
              aria-expanded={open}
              aria-controls="mobile-nav"
              onClick={() => setOpen((v) => !v)}
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
              </svg>
            </button>
          </div>
        </div>

        {open && (
          <nav id="mobile-nav" aria-label={t('Mobile menu')} className="border-t border-white/10 page-x pt-2 pb-5 min-[861px]:hidden">
            {userNav.map((item) => (
              <Link key={item.label} href={item.href} onClick={() => setOpen(false)} className={cn('block py-3 font-medium', item.match && pathname.startsWith(item.match) && 'text-acc')}>
                {t(item.label)}
              </Link>
            ))}

            <div className="mt-3 border-t border-white/10 pt-4">
              {status === 'authenticated' ? (
                <>
                  <div className="flex items-center gap-3">
                    <Avatar name={user.name} size={40} />
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{user.name}</p>
                      <p className="truncate text-sm text-mute">{user.email}</p>
                    </div>
                  </div>
                  <Link href="/orders" onClick={() => setOpen(false)} className="mt-4 block rounded-lg border border-white/30 py-3 text-center font-medium hover:bg-white/10">
                    {t('My orders')}
                  </Link>
                  <div className="mt-3 grid grid-cols-2 gap-3">
                    <Link href="/profile" onClick={() => setOpen(false)} className="rounded-lg border border-white/30 py-3 text-center font-medium hover:bg-white/10">
                      {t('My profile')}
                    </Link>
                    <button type="button" onClick={handleLogout} className="rounded-lg border border-red-300/40 py-3 font-medium text-red-300 hover:bg-white/10">
                      {t('Sign out')}
                    </button>
                  </div>
                </>
              ) : (
                <Link href={signInHref} onClick={() => setOpen(false)} className="block rounded-lg bg-acc py-3 text-center font-semibold text-accink">
                  {t('Sign in')}
                </Link>
              )}
            </div>
          </nav>
        )}
      </header>

      {/* Home: header floats over the hero. Other pages: reserve its height. */}
      {!isHome && <div aria-hidden="true" className="h-[calc(72px+env(safe-area-inset-top,0px))]" />}
    </>
  );
}
