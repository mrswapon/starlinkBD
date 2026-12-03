'use client';

import Link from 'next/link';
import ProductImage from './ProductImage';
import QuickAdd from './QuickAdd';
import { formatPrice } from '@/shared/utils/format';
import { useT } from '@/shared/i18n/createI18n';

// The image + text link to the product page; the cart button sits beside the price
export default function ProductCard({ product }) {
  const t = useT();
  return (
    <div className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-card transition-colors hover:border-acc/50">
      <Link href={`/shop/${product.slug}`} className="flex flex-1 flex-col">
        <div className="relative overflow-hidden">
          <ProductImage
            product={product}
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
            className="aspect-[4/3] transition-transform duration-500 group-hover:scale-[1.03]"
          />
          {!product.inStock && (
            <span className="absolute top-3 left-3 rounded-full bg-black/60 px-2.5 py-1 text-xs font-semibold backdrop-blur">{t('Out of stock')}</span>
          )}
        </div>
        <div className="flex flex-1 flex-col px-5 pt-5">
          <span className="text-xs font-semibold tracking-wider text-mute uppercase">{product.category?.name}</span>
          <h3 className="mt-1 text-lg font-bold">{product.name}</h3>
          <p className="mt-1.5 line-clamp-2 text-sm text-mute">{product.description}</p>
        </div>
      </Link>
      <div className="flex items-center justify-between gap-3 p-5 pt-4">
        <span className="text-xl font-bold">{formatPrice(product.price)}</span>
        <QuickAdd product={product} />
      </div>
    </div>
  );
}
