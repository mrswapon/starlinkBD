import ProductForm from '@/admin/components/products/ProductForm';

// Admin pages render after a session check in the browser, so they can't be
// "instant" (prerendered). Opt out of Next's instant-navigation check (dev overlay error).
export const instant = false;

export const metadata = { title: 'Edit product' };

// The form loads the product in the browser (after the sign-in check), so nothing
// is prebuilt. Cache Components needs at least one entry → a placeholder id.
export async function generateStaticParams() {
  return [{ id: 'placeholder' }];
}

export default async function EditProductPage({ params }) {
  const { id } = await params;
  return <ProductForm id={id} />;
}
