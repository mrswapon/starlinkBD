import Section from '@/user/components/ui/Section';
import CartView from '@/user/components/cart/CartView';

export const metadata = { title: 'Your cart | StarlinkBD' };

export default function CartPage() {
  return (
    <Section level={1} title="Your cart" className="pt-12 sm:pt-16">
      <CartView />
    </Section>
  );
}
