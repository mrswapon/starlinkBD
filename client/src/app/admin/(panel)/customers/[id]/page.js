import CustomerDetail from '@/admin/components/ops/CustomerDetail';

export const metadata = { title: 'Customer' };

export async function generateStaticParams() {
  return [{ id: 'u1' }];
}

export default async function Page({ params }) {
  const { id } = await params;
  return <CustomerDetail id={id} />;
}
