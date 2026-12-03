import Section from '@/user/components/ui/Section';
import OrdersPage from '@/user/components/orders/OrdersPage';

export const metadata = { title: 'My orders | StarlinkBD' };

export default function MyOrdersRoute() {
  return (
    <Section className="pt-10 sm:pt-14">
      <OrdersPage />
    </Section>
  );
}
