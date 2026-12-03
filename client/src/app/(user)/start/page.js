import { Suspense } from 'react';
import Section from '@/user/components/ui/Section';
import OrderPlanPage from '@/user/components/order/OrderPlanPage';

export const metadata = { title: 'Order Starlink | StarlinkBD' };

// Plan order, page 1: choose a plan -> Checkout
export default function StartPage() {
  return (
    <Section className="pt-10 sm:pt-14">
      <Suspense fallback={<div className="h-[600px] animate-pulse rounded-2xl bg-card" />}>
        <OrderPlanPage />
      </Suspense>
    </Section>
  );
}
