'use client';

import Link from 'next/link';
import { useState } from 'react';
import Section from '@/user/components/ui/Section';
import ProductImage from './ProductImage';
import ProductCard from './ProductCard';
import AddToCart from './AddToCart';
import { useProduct, useProducts } from '@/shared/services/contentService';
import { formatPrice } from '@/shared/utils/format';
import { cn } from '@/shared/utils/cn';
import { useI18n } from '@/shared/i18n/createI18n';

// Product page. Data: Admin → Products (published only).
export default function ProductDetail({ slug }) {
  const { lang, t } = useI18n();
  const { product, ready } = useProduct(slug, { lang });
  const { products } = useProducts({ lang });
  const [active, setActive] = useState(0);

  if (!product) {
    // Server render / first paint for products added in the admin -> skeleton until the store loads
    if (!ready) return <Section><div className="h-96 animate-pulse rounded-2xl bg-card" aria-label={t('Loading product')} /></Section>;
    return (
      <Section>
        <div className="rounded-2xl border border-line bg-card p-10 text-center">
          <h1 className="text-2xl font-bold">{t('Product not found')}</h1>
          <p className="mt-2 text-mute">{t('It may have been removed or is no longer available.')}</p>
          <Link href="/shop" className="mt-6 inline-block font-semibold text-acc hover:underline">← {t('Back to shop')}</Link>
        </div>
      </Section>
    );
  }

  const images = product.images ?? [];
  const current = images[Math.min(active, images.length - 1)]?.url ?? null;
  const related = products.filter((p) => p.categoryId === product.categoryId && p.id !== product.id).slice(0, 4);
  const more = related.length ? related : products.filter((p) => p.id !== product.id).slice(0, 4);

  return (
    <>
      <Section className="pt-8 sm:pt-12">
        <nav aria-label={t('Breadcrumb')} className="mb-6 text-sm text-mute">
          <Link href="/shop" className="hover:text-ink">{t('Shop')}</Link>
          <span className="mx-2">/</span>
          <span className="text-ink">{product.name}</span>
        </nav>

        <div className="grid gap-8 lg:grid-cols-2 lg:gap-12">
          <div>
            <ProductImage product={product} src={current} priority sizes="(max-width: 1024px) 100vw, 50vw" className="aspect-square rounded-2xl border border-line" />
            {images.length > 1 && (
              <ul className="mt-3 flex gap-2 overflow-x-auto pb-1">
                {images.map((img, i) => (
                  <li key={img.url.slice(-40) + i}>
                    <button
                      type="button"
                      onClick={() => setActive(i)}
                      aria-label={t('Show image {n}', { n: i + 1 })}
                      aria-current={i === active}
                      className={cn('block overflow-hidden rounded-lg border-2', i === active ? 'border-acc' : 'border-transparent opacity-70 hover:opacity-100')}
                    >
                      <ProductImage product={product} src={img.url} sizes="80px" className="h-16 w-16" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="flex flex-col">
            <span className="text-xs font-semibold tracking-wider text-mute uppercase">{product.category?.name}</span>
            <h1 className="mt-2 text-[clamp(1.9rem,4vw,2.8rem)] leading-tight font-bold">{product.name}</h1>
            <p className="mt-4 text-3xl font-bold">{formatPrice(product.price)}</p>
            <p className={`mt-2 text-sm font-medium ${product.inStock ? 'text-green-300' : 'text-red-300'}`}>
              ● {product.inStock ? t('In stock — delivery in 2–5 days') : t('Out of stock')}
            </p>

            {product.description && <p className="mt-6 text-mute">{product.description}</p>}

            {product.highlights?.length > 0 && (
              <ul className="mt-6 space-y-2.5">
                {product.highlights.map((h) => (
                  <li key={h} className="flex gap-3">
                    <svg className="mt-1 shrink-0 text-acc" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12l5 5L20 7" /></svg>
                    {h}
                  </li>
                ))}
              </ul>
            )}

            <AddToCart product={product} />

            <div className="mt-8 grid grid-cols-2 gap-3 border-t border-line pt-6 text-sm text-mute">
              {['Delivery across Bangladesh', 'Installation available', '1-year local warranty', 'Bangla & English support'].map((item) => (
                <span key={item} className="flex gap-2"><span className="text-acc">✓</span>{t(item)}</span>
              ))}
            </div>
          </div>
        </div>
      </Section>

      {more.length > 0 && (
        <Section band title="You may also like">
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {more.map((p) => <li key={p.id}><ProductCard product={p} /></li>)}
          </ul>
        </Section>
      )}
    </>
  );
}
