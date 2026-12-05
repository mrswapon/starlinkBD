'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import QtyStepper from '@/user/components/ui/QtyStepper';
import { addToCart, openCart, MAX_QTY } from '@/user/cart/cartStore';
import { useT } from '@/shared/i18n/createI18n';

// Product page: quantity + Add to cart (opens the drawer) + Buy now (goes to cart)
export default function AddToCart({ product }) {
  const router = useRouter();
  const t = useT();
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);

  if (!product.inStock) {
    return (
      <div className="mt-8">
        <span className="block cursor-not-allowed rounded-lg bg-white/10 px-8 py-4 text-center font-bold text-mute sm:inline-block">{t('Out of stock')}</span>
        <p className="mt-3 text-sm text-mute">
          {t('Want it when it’s back?')} <Link href="/#support" className="font-semibold text-acc hover:underline">{t('Ask our team')}</Link>
        </p>
      </div>
    );
  }

  function handleAdd() {
    if (addToCart(product.slug, qty, product)) {
      setAdded(true);
      setTimeout(() => setAdded(false), 2000);
      openCart();
    }
  }

  function handleBuyNow() {
    if (addToCart(product.slug, qty, product)) router.push('/cart');
  }

  return (
    <div className="mt-8 space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <QtyStepper value={qty} onChange={setQty} max={MAX_QTY} />
        <button
          type="button"
          onClick={handleAdd}
          className="min-w-[12rem] flex-1 cursor-pointer rounded-lg bg-acc px-8 py-3.5 text-[1.05rem] font-bold text-accink hover:brightness-[.94]"
        >
          {added ? t('Added ✓') : t('Add to cart')}
        </button>
      </div>
      <button type="button" onClick={handleBuyNow} className="w-full cursor-pointer rounded-lg border border-line px-8 py-3.5 font-semibold hover:border-white/30">
        {t('Buy now')}
      </button>
      <p className="pt-1 text-sm text-mute">
        {t('Questions first?')} <Link href="/#support" className="font-semibold text-acc hover:underline">{t('Ask our team')}</Link>
      </p>
    </div>
  );
}
