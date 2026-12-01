import OrderDetail from '@/admin/components/ops/OrderDetail';

export const metadata = { title: 'Order' };

// Sample orders are prebuilt; others render on request (Phase 4: from the database).
export async function generateStaticParams() {
  return [{ id: 'o1' }];
}

export default async function Page({ params }) {
  const { id } = await params;
  return <OrderDetail id={id} />;
}
