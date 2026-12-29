import { Suspense } from 'react';
import ProductDetail from '@/user/components/shop/ProductDetail';
import { getPublishedProducts, getPublishedProduct } from '@/shared/lib/serverApi';

// Prebuild pages for the products in the database at build time; products added
// later render on request. (Cache Components needs at least one entry, so a
// placeholder is used when the API can't be reached — it shows "Product not found".)
export async function generateStaticParams() {
  const products = await getPublishedProducts();
  return products.length ? products.map((p) => ({ slug: p.slug })) : [{ slug: '__placeholder__' }];
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const product = await getPublishedProduct(slug);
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
