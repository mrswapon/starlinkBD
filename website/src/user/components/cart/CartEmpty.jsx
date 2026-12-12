'use client';

import Link from 'next/link';
import { closeCart } from '@/user/cart/cartStore';
import { useT } from '@/shared/i18n/createI18n';

export default function CartEmpty() {
  const t = useT();
  return (
    <div className="flex flex-col items-center py-12 text-center">
      <span className="mb-5 inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-acc/15 text-acc">
        <CartIcon size={30} />
      </span>
      <p className="text-lg font-bold">{t('Your cart is empty')}</p>
      <p className="mt-1 text-mute">{t('Browse kits, routers and accessories.')}</p>
      <Link href="/shop" onClick={closeCart} className="mt-6 rounded-lg bg-acc px-6 py-3 font-semibold text-accink hover:brightness-[.94]">
        {t('Go to shop')}
      </Link>
    </div>
  );
}

export function CartIcon({ size = 22 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="9" cy="21" r="1" /><circle cx="20" cy="21" r="1" />
      <path d="M1 1h4l2.7 13.4a2 2 0 0 0 2 1.6h9.7a2 2 0 0 0 2-1.6L23 6H6" />
    </svg>
  );
}
