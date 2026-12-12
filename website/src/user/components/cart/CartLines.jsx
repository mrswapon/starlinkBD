'use client';

import Link from 'next/link';
import ProductImage from '@/user/components/shop/ProductImage';
import QtyStepper from '@/user/components/ui/QtyStepper';
import { setQty, removeFromCart, closeCart, MAX_QTY } from '@/user/cart/cartStore';
import { formatPrice } from '@/shared/utils/format';
import { useT } from '@/shared/i18n/createI18n';

// List of cart items with quantity + remove. Used in the drawer and on /cart.
export default function CartLines({ lines, large = false }) {
  const t = useT();
  return (
    <ul className="divide-y divide-line">
      {lines.map(({ slug, qty, product }) => (
        <li key={slug} className="flex gap-4 py-4">
          <Link href={`/shop/${slug}`} onClick={closeCart} className="shrink-0">
            <ProductImage product={product} sizes="96px" className={large ? 'h-24 w-24 rounded-xl' : 'h-20 w-20 rounded-lg'} />
          </Link>
          <div className="flex min-w-0 flex-1 flex-col">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <Link href={`/shop/${slug}`} onClick={closeCart} className="font-semibold hover:underline">{product.name}</Link>
                <p className="text-sm text-mute">{t('{price} each', { price: formatPrice(product.price) })}</p>
              </div>
              <p className="shrink-0 font-bold">{formatPrice(product.price * qty)}</p>
            </div>
            <div className="mt-auto flex items-center justify-between gap-3 pt-3">
              <QtyStepper size="sm" value={qty} max={MAX_QTY} onChange={(q) => setQty(slug, q)} label={t('Quantity of {name}', { name: product.name })} />
              <button type="button" onClick={() => removeFromCart(slug)} className="text-sm text-mute hover:text-red-300" aria-label={t('Remove {name} from cart', { name: product.name })}>
                {t('Remove')}
              </button>
            </div>
            {!product.inStock && <p className="mt-2 text-sm text-red-300">{t('Now out of stock — remove to continue.')}</p>}
          </div>
        </li>
      ))}
    </ul>
  );
}
