'use client';

import Link from 'next/link';
import { useEffect, useRef } from 'react';
import CartLines from './CartLines';
import CartEmpty from './CartEmpty';
import { useAuth, gateHref } from '@/user/auth/useAuth';
import { useCart, closeCart } from '@/user/cart/cartStore';
import { formatPrice } from '@/shared/utils/format';
import { useT } from '@/shared/i18n/createI18n';

// Slide-over mini cart: opens after "Add to cart" and from the header cart icon
export default function CartDrawer() {
  const { open, lines, count, subtotal } = useCart();
  const closeRef = useRef(null);
  const t = useT();
  const { status } = useAuth();

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === 'Escape' && closeCart();
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[70]" role="dialog" aria-modal="true" aria-label={t('Shopping cart')}>
      <div className="absolute inset-0 animate-[fade-in_.2s_ease-out] bg-black/60 backdrop-blur-sm" onClick={closeCart} />

      <aside className="absolute inset-y-0 right-0 flex w-full max-w-md animate-[drawer-in_.25s_ease-out] flex-col border-l border-line bg-bg pt-[env(safe-area-inset-top,0px)] pb-[env(safe-area-inset-bottom,0px)] shadow-2xl">
        <div className="flex h-[72px] shrink-0 items-center justify-between border-b border-line px-5">
          <h2 className="text-lg font-bold">
            {t('Your cart')} {count > 0 && <span className="font-normal text-mute">({count})</span>}
          </h2>
          <button ref={closeRef} type="button" onClick={closeCart} aria-label={t('Close cart')} className="inline-flex h-11 w-11 items-center justify-center rounded-lg hover:bg-white/10">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5">
          {lines.length ? <CartLines lines={lines} /> : <CartEmpty />}
        </div>

        {lines.length > 0 && (
          <div className="shrink-0 space-y-3 border-t border-line p-5">
            <div className="flex justify-between text-lg font-bold">
              <span>{t('Subtotal')}</span>
              <span>{formatPrice(subtotal)}</span>
            </div>
            <p className="text-sm text-mute">{t('Delivery and installation are calculated at checkout.')}</p>
            <Link href={gateHref(status, '/checkout')} onClick={closeCart} className="block rounded-lg bg-acc p-4 text-center font-bold text-accink hover:brightness-[.94]">
              {t('Checkout')}
            </Link>
            <Link href="/cart" onClick={closeCart} className="block rounded-lg border border-line p-3 text-center font-semibold hover:border-white/30">
              {t('View cart')}
            </Link>
          </div>
        )}
      </aside>
    </div>
  );
}
