import { Suspense } from 'react';
import Section from '@/user/components/ui/Section';
import OrderDetailPage from '@/user/components/orders/OrderDetailPage';

export const metadata = { title: 'Order details | StarlinkBD' };

// Orders are per customer (read in the browser); at least one param is required here.
// Loaded in the browser; Cache Components needs at least one prebuilt entry → placeholder.
export async function generateStaticParams() {
  return [{ id: 'o1' }];
}

// Read the URL param inside <Suspense> so navigation can show the page shell instantly
async function Detail({ params }) {
  const { id } = await params;
  return <OrderDetailPage id={id} />;
}

export default function OrderDetailRoute({ params }) {
  return (
    <Section className="pt-10 sm:pt-14">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-card" aria-label="Loading order" />}>
        <Detail params={params} />
      </Suspense>
    </Section>
  );
}
