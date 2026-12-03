'use client';

import Link from 'next/link';
import { useState } from 'react';
import CheckoutForm, { SummaryGroup } from './CheckoutForm';
import { useCart, clearCart } from '@/user/cart/cartStore';
import { useSettings } from '@/shared/services/contentService';
import { placeOrder } from '@/shared/services/opsService';
import { formatPrice } from '@/shared/utils/format';
import { useI18n } from '@/shared/i18n/createI18n';

// Shop checkout: /cart -> /checkout (same form as plan orders)
export default function CartCheckout() {
  const { ready, lines, subtotal } = useCart();
  const { lang, t } = useI18n();
  const { settings } = useSettings({ lang });
  // once the order is placed the cart is emptied — keep showing the form so its
  // "Order submitted" message appears instead of "Your cart is empty"
  const [placed, setPlaced] = useState(false);

  if (!ready) return <div className="h-[700px] animate-pulse rounded-2xl bg-card" aria-label={t('Loading')} />;

  if (!lines.length && !placed) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-line bg-card p-8 text-center">
        <h1 className="text-2xl font-bold">{t('Your cart is empty')}</h1>
        <Link href="/shop" className="mt-6 inline-block rounded-lg bg-acc px-6 py-3 font-semibold text-accink">{t('Go to shop')}</Link>
      </div>
    );
  }

  const outOfStock = lines.some((l) => !l.product.inStock);
  const summary = (
    <>
      <SummaryGroup title={t('Items')} rows={lines.map((l) => [`${l.product.name}${l.qty > 1 ? ` × ${l.qty}` : ''}`, formatPrice(l.product.price * l.qty)])} />
      <SummaryGroup title={t('One-Time Payment')} rows={[[t('Subtotal'), formatPrice(subtotal)], [t('Shipping & Handling'), formatPrice(settings.shippingFee)]]} />
      {outOfStock && <p className="rounded-lg bg-red-400/10 p-3 text-sm text-red-300">{t('Something in your cart is out of stock.')} <Link href="/cart" className="underline">{t('Update your cart')}</Link> {t('to continue.')}</p>}
    </>
  );

  return (
    <CheckoutForm
      backHref="/cart"
      summary={summary}
      totalDue={subtotal + settings.shippingFee}
      disabled={outOfStock}
      onSubmit={async (v) => {
        const res = await placeOrder({
          kind: 'shop',
          cart: lines.map((l) => ({ slug: l.slug, qty: l.qty })),
          contact: { email: v.email, firstName: v.firstName, lastName: v.lastName, phone: v.phone },
          address: { postcode: v.postcode, line1: v.line1, line2: v.line2, line3: v.line3, city: v.city, district: v.district },
        });
        setPlaced(true);
        clearCart();
        return res;
      }}
    />
  );
}
