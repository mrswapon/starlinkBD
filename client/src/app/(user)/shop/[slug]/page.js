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

export default async function ProductPage({ params }) {
  const { slug } = await params;
  return <ProductDetail slug={slug} />;
}
