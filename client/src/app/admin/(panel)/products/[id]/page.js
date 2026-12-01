import ProductForm from '@/admin/components/products/ProductForm';
import { SEED } from '@/shared/data/seed';

export const metadata = { title: 'Edit product' };

// Starting products are prebuilt; new ones render on request.
export async function generateStaticParams() {
  return SEED.products.map((p) => ({ id: p.id }));
}

export default async function EditProductPage({ params }) {
  const { id } = await params;
  return <ProductForm id={id} />;
}
