import CustomerDetail from '@/admin/components/ops/CustomerDetail';

// Admin pages render after a session check in the browser, so they can't be
// "instant" (prerendered). Opt out of Next's instant-navigation check (dev overlay error).
export const instant = false;

export const metadata = { title: 'Customer' };

// Loaded in the browser; Cache Components needs at least one prebuilt entry → placeholder.
export async function generateStaticParams() {
  return [{ id: 'u1' }];
}

export default async function Page({ params }) {
  const { id } = await params;
  return <CustomerDetail id={id} />;
}
