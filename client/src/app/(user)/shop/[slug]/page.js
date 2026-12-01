import Link from 'next/link';
import { notFound } from 'next/navigation';
import Section from '@/user/components/ui/Section';
import ProductImage from '@/user/components/shop/ProductImage';
import ProductCard from '@/user/components/shop/ProductCard';
import { products, getProduct, formatPrice, categoryLabel } from '@/user/config/shop';

export async function generateStaticParams() {
  return products.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }) {
  const product = getProduct((await params).slug);
  return product
    ? { title: `${product.name} | StarlinkBD Shop`, description: product.description }
    : { title: 'Product not found | StarlinkBD' };
}

export default async function ProductPage({ params }) {
  const product = getProduct((await params).slug);
  if (!product) notFound();

  const related = products.filter((p) => p.category === product.category && p.id !== product.id).slice(0, 4);
  const more = related.length ? related : products.filter((p) => p.id !== product.id).slice(0, 4);

  return (
    <>
      <Section className="pt-8 sm:pt-12">
        <nav aria-label="Breadcrumb" className="mb-6 text-sm text-mute">
          <Link href="/shop" className="hover:text-ink">Shop</Link>
          <span className="mx-2">/</span>
          <span className="text-ink">{product.name}</span>
        </nav>

        <div className="grid gap-8 lg:grid-cols-2 lg:gap-12">
          <ProductImage product={product} priority sizes="(max-width: 1024px) 100vw, 50vw" className="aspect-square rounded-2xl border border-line" />

          <div className="flex flex-col">
            <span className="text-xs font-semibold tracking-wider text-mute uppercase">{categoryLabel(product.category)}</span>
            <h1 className="mt-2 text-[clamp(1.9rem,4vw,2.8rem)] leading-tight font-bold">{product.name}</h1>
            <p className="mt-4 text-3xl font-bold">{formatPrice(product.price)}</p>
            <p className={`mt-2 text-sm font-medium ${product.inStock ? 'text-green-300' : 'text-red-300'}`}>
              {product.inStock ? '● In stock — delivery in 2–5 days' : '● Out of stock'}
            </p>

            <p className="mt-6 text-mute">{product.description}</p>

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

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              {product.inStock ? (
                // TODO: cart / checkout. For now orders go through the support team.
                <Link href="/#support" className="rounded-lg bg-acc px-8 py-4 text-center text-[1.05rem] font-bold text-accink hover:brightness-[.94]">
                  Order now
                </Link>
              ) : (
                <span className="cursor-not-allowed rounded-lg bg-white/10 px-8 py-4 text-center font-bold text-mute">Out of stock</span>
              )}
              <Link href="/#support" className="rounded-lg border border-line px-8 py-4 text-center font-semibold hover:border-white/30">
                Ask a question
              </Link>
            </div>

            <div className="mt-8 grid grid-cols-2 gap-3 border-t border-line pt-6 text-sm text-mute">
              {['Delivery across Bangladesh', 'Installation available', '1-year local warranty', 'Bangla & English support'].map((t) => (
                <span key={t} className="flex gap-2"><span className="text-acc">✓</span>{t}</span>
              ))}
            </div>
          </div>
        </div>
      </Section>

      <Section band title="You may also like">
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {more.map((p) => <li key={p.id}><ProductCard product={p} /></li>)}
        </ul>
      </Section>
    </>
  );
}
