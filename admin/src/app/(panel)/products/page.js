import ProductsList from '@/admin/components/products/ProductsList';

// Admin pages render after a session check in the browser, so they can't be
// "instant" (prerendered). Opt out of Next's instant-navigation check (dev overlay error).
export const instant = false;

export const metadata = { title: 'Products' };

export default function ProductsPage() {
  return <ProductsList />;
}
