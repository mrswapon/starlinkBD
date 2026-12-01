import Section from '@/user/components/ui/Section';
import ProductGrid from '@/user/components/shop/ProductGrid';
import { shop, products } from '@/user/config/shop';

export const metadata = {
  title: 'Shop | StarlinkBD',
  description: shop.lead,
};

export default function ShopPage() {
  return (
    <Section title={shop.title} lead={shop.lead} className="pt-12 sm:pt-16">
      <ProductGrid products={products} />
    </Section>
  );
}
