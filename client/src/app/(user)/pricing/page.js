import { Suspense } from 'react';
import Section from '@/user/components/ui/Section';
import PricingPage from '@/user/components/pricing/PricingPage';

export const metadata = { title: 'Setup price | StarlinkBD' };

// Setup price for the address typed on the home page (signed-in customers only)
export default function PricingRoute() {
  return (
    <Section className="pt-10 sm:pt-14">
      <Suspense fallback={<div className="h-[520px] animate-pulse rounded-2xl bg-card" />}>
        <PricingPage />
      </Suspense>
    </Section>
  );
}
