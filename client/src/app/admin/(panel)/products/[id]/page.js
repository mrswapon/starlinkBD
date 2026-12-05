import ProductForm from '@/admin/components/products/ProductForm';
import { SEED } from '@/shared/data/seed';

// Admin pages render after a session check in the browser, so they can't be
// "instant" (prerendered). Opt out of Next's instant-navigation check (dev overlay error).
export const instant = false;

export const metadata = { title: 'Edit product' };

// Starting products are prebuilt; new ones render on request.
export async function generateStaticParams() {
  return SEED.products.map((p) => ({ id: p.id }));
}

export default async function EditProductPage({ params }) {
  const { id } = await params;
  return <ProductForm id={id} />;
}
