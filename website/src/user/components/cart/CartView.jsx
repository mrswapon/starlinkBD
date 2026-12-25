'use client';

import Link from 'next/link';
import CartLines from './CartLines';
import CartEmpty from './CartEmpty';
import { useAuth, gateHref } from '@/user/auth/useAuth';
import { useCart, clearCart } from '@/user/cart/cartStore';
import { formatPrice } from '@/shared/utils/format';
import { useT } from '@/shared/i18n/createI18n';

// Full cart page: items + order summary
export default function CartView() {
  const { ready, lines, count, subtotal } = useCart();
  const t = useT();
  const { status } = useAuth();

  if (!ready) return <div className="h-64 animate-pulse rounded-2xl bg-card" aria-label={t('Loading cart')} />;
  if (!lines.length) return <div className="rounded-2xl border border-line bg-card"><CartEmpty /></div>;

  const blocked = lines.some((l) => !l.product.inStock);

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
      <div className="rounded-2xl border border-line bg-card px-5 sm:px-6">
        <div className="flex items-center justify-between border-b border-line py-4">
          <p className="font-semibold">{t(count === 1 ? '{n} item' : '{n} items', { n: count })}</p>
          <button type="button" onClick={clearCart} className="text-sm text-mute hover:text-red-300">{t('Clear cart')}</button>
        </div>
        <CartLines lines={lines} large />
      </div>

      <aside className="space-y-4 rounded-2xl border border-line bg-card p-6 lg:sticky lg:top-[96px]">
        <h2 className="text-lg font-bold">{t('Order summary')}</h2>
        <dl className="space-y-3 text-sm">
          <div className="flex justify-between"><dt className="text-mute">{t('Subtotal')}</dt><dd className="font-semibold">{formatPrice(subtotal)}</dd></div>
          <div className="flex justify-between"><dt className="text-mute">{t('Delivery')}</dt><dd>{t('Calculated at checkout')}</dd></div>
          <div className="flex justify-between"><dt className="text-mute">{t('Installation')}</dt><dd>{t('Optional, at checkout')}</dd></div>
        </dl>
        <div className="flex justify-between border-t border-line pt-4 text-lg font-bold">
          <span>{t('Total')}</span>
          <span>{formatPrice(subtotal)}</span>
        </div>
        {blocked ? (
          <p className="rounded-lg bg-red-400/10 p-3 text-sm text-red-300">{t('Remove out-of-stock items to continue.')}</p>
        ) : (
          <Link href={gateHref(status, '/checkout')} className="block rounded-lg bg-acc p-4 text-center font-bold text-accink hover:brightness-[.94]">
            {t('Proceed to checkout')}
          </Link>
        )}
        <Link href="/shop" className="block text-center text-sm font-semibold text-acc hover:underline">← {t('Continue shopping')}</Link>
      </aside>
    </div>
  );
}
