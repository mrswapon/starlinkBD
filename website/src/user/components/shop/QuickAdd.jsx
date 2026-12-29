'use client';

import { useRouter } from 'next/navigation';
import { useAuth, gateHref } from '@/user/auth/useAuth';
import { addToCart, openCart } from '@/user/cart/cartStore';
import { useT } from '@/shared/i18n/createI18n';

const btn = 'inline-flex items-center justify-center gap-1.5 rounded-lg px-3.5 py-2.5 text-sm font-semibold transition-colors';

// Product card buttons: Add (to cart, opens the drawer; no sign-in) + Buy (adds 1; guests sign in, then go to the cart)
export default function QuickAdd({ product }) {
  const t = useT();
  const router = useRouter();
  const { status } = useAuth();
  if (!product.inStock) {
    return <p className="rounded-lg border border-line py-2.5 text-center text-sm text-mute">{t('Unavailable')}</p>;
  }
  return (
    <div className="grid grid-cols-2 gap-2">
      <button
        type="button"
        onClick={() => addToCart(product.slug, 1, product) && openCart()}
        aria-label={t('Add {name} to cart', { name: product.name })}
        className={`${btn} border border-line hover:border-acc/60 hover:text-acc`}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
        {t('Add')}
      </button>
      <button
        type="button"
        onClick={() => addToCart(product.slug, 1, product) && router.push(gateHref(status, '/cart'))}
        aria-label={t('Buy {name}', { name: product.name })}
        className={`${btn} bg-acc text-accink hover:brightness-[.94]`}
      >
        {t('Buy')}
      </button>
    </div>
  );
}
