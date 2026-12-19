import { Suspense } from 'react';
import Section from '@/user/components/ui/Section';
import ServiceCheckout from '@/user/components/order/ServiceCheckout';

export const metadata = { title: 'Order a service | StarlinkBD' };

// Cache Components needs at least one prebuilt entry; real services render on request.
export function generateStaticParams() {
  return [{ id: '__placeholder__' }];
}

// Read the URL param inside <Suspense> so navigation can show the page shell instantly
async function Checkout({ params }) {
  const { id } = await params;
  return <ServiceCheckout id={id} />;
}

// Service order: contact + address -> Submit
export default function ServiceOrderPage({ params }) {
  return (
    <Section className="pt-10 sm:pt-14">
      <Suspense fallback={<div className="h-[700px] animate-pulse rounded-2xl bg-card" aria-label="Loading" />}>
        <Checkout params={params} />
      </Suspense>
    </Section>
  );
}
