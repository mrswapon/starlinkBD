'use client';

import { addToCart, openCart } from '@/user/cart/cartStore';
import { useT } from '@/shared/i18n/createI18n';

// Small "add to cart" button on product cards
export default function QuickAdd({ product }) {
  const t = useT();
  if (!product.inStock) return <span className="text-sm text-mute">{t('Unavailable')}</span>;
  return (
    <button
      type="button"
      onClick={() => addToCart(product.slug, 1) && openCart()}
      aria-label={t('Add {name} to cart', { name: product.name })}
      className="inline-flex items-center gap-1.5 rounded-lg bg-acc px-3.5 py-2 text-sm font-semibold text-accink hover:brightness-[.94]"
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
      {t('Add')}
    </button>
  );
}
