import Section from '@/user/components/ui/Section';
import CartCheckout from '@/user/components/order/CartCheckout';

export const metadata = { title: 'Checkout | StarlinkBD' };

// Shop cart checkout: contact + shipping address -> Submit
export default function CheckoutPage() {
  return (
    <Section className="pt-10 sm:pt-14">
      <CartCheckout />
    </Section>
  );
}
