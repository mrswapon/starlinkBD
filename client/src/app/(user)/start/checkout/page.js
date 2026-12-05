import Section from '@/user/components/ui/Section';
import PlanCheckout from '@/user/components/order/PlanCheckout';

export const metadata = { title: 'Checkout | StarlinkBD' };

// Plan order, page 2: contact + shipping address -> Submit
export default function PlanCheckoutPage() {
  return (
    <Section className="pt-10 sm:pt-14">
      <PlanCheckout />
    </Section>
  );
}
