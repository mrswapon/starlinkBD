import Section from '@/user/components/ui/Section';
import CheckoutGate from '@/user/components/cart/CheckoutGate';

export const metadata = { title: 'Checkout | StarlinkBD' };

export default function CheckoutPage() {
  return (
    <Section title="Checkout" className="pt-12 sm:pt-16">
      <CheckoutGate />
    </Section>
  );
}
