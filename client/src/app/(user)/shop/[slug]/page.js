import { Suspense } from 'react';
import ProductDetail from '@/user/components/shop/ProductDetail';
import { SEED } from '@/shared/data/seed';

// Prebuild pages for the starting products. Products added later in the admin
// render on request (Phase 4: generated from the database).
export async function generateStaticParams() {
  return SEED.products.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const product = SEED.products.find((p) => p.slug === slug);
  return product
    ? { title: `${product.name} | StarlinkBD Shop`, description: product.description }
    : { title: 'Shop | StarlinkBD' };
}

// Read the URL param inside <Suspense> so navigation can show the page shell instantly
async function Detail({ params }) {
  const { slug } = await params;
  return <ProductDetail slug={slug} />;
}

export default function ProductPage({ params }) {
  return (
    <Suspense fallback={<div className="mx-auto my-16 h-96 max-w-6xl animate-pulse rounded-2xl bg-card" aria-label="Loading product" />}>
      <Detail params={params} />
    </Suspense>
  );
}
