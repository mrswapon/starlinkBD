import OrderDetail from '@/admin/components/ops/OrderDetail';

// Admin pages render after a session check in the browser, so they can't be
// "instant" (prerendered). Opt out of Next's instant-navigation check (dev overlay error).
export const instant = false;

export const metadata = { title: 'Order' };

// Orders load in the browser after the sign-in check; nothing is prebuilt.
// Cache Components needs at least one entry → a placeholder id.
export async function generateStaticParams() {
  return [{ id: 'o1' }];
}

export default async function Page({ params }) {
  const { id } = await params;
  return <OrderDetail id={id} />;
}
