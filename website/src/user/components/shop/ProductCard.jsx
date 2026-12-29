'use client';

import ProductImage from './ProductImage';
import QuickAdd from './QuickAdd';
import { formatPrice } from '@/shared/utils/format';
import { useT } from '@/shared/i18n/createI18n';

// Compact store card for the swipe row: image, name, price, Add + Buy.
// No details page link; the shop is browsed by scrolling left / right.
export default function ProductCard({ product }) {
  const t = useT();
  return (
    <div className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-card transition-colors hover:border-acc/50">
      <div className="relative overflow-hidden">
        <ProductImage
          product={product}
          sizes="(max-width: 640px) 80vw, (max-width: 1024px) 50vw, 25vw"
          className="aspect-square transition-transform duration-500 group-hover:scale-[1.04]"
        />
        {!product.inStock && (
          <span className="absolute top-3 left-3 rounded-full bg-black/60 px-2.5 py-1 text-xs font-semibold backdrop-blur">{t('Out of stock')}</span>
        )}
        <span className="absolute right-3 bottom-3 rounded-full bg-black/65 px-3 py-1 text-sm font-bold backdrop-blur">{formatPrice(product.price)}</span>
      </div>
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="min-w-0">
          {product.category?.name && (
            <span className="block truncate text-[11px] font-semibold tracking-wider text-mute uppercase">{product.category.name}</span>
          )}
          <h3 className="mt-0.5 line-clamp-2 text-base leading-snug font-bold">{product.name}</h3>
        </div>
        <div className="mt-auto">
          <QuickAdd product={product} />
        </div>
      </div>
    </div>
  );
}
