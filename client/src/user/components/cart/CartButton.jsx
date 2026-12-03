'use client';

import { CartIcon } from './CartEmpty';
import { useCart, openCart } from '@/user/cart/cartStore';
import { useT } from '@/shared/i18n/createI18n';

// Header cart icon with item count badge
export default function CartButton() {
  const { count, ready } = useCart();
  const t = useT();
  // Only shown when the cart has something in it (keeps the header to Shop + Sign in)
  if (!ready || count === 0) return null;
  return (
    <button
      type="button"
      onClick={openCart}
      aria-label={count ? t(count === 1 ? 'Open cart, {count} item' : 'Open cart, {count} items', { count }) : t('Open cart')}
      className="relative inline-flex h-11 w-11 items-center justify-center rounded-lg hover:bg-white/20"
    >
      <CartIcon />
      {ready && count > 0 && (
        <span className="absolute top-1 right-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-acc px-1 text-[11px] font-bold text-accink">
          {count > 99 ? '99+' : count}
        </span>
      )}
    </button>
  );
}
