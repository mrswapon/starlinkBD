import Section from '@/user/components/ui/Section';
import ProductGrid from '@/user/components/shop/ProductGrid';
import { sections } from '@/user/config/home';

export const metadata = {
  title: 'Shop | StarlinkBD',
  description: sections.shop.lead,
};

export default function ShopPage() {
  return (
    <Section title={sections.shop.title} lead={sections.shop.lead} className="pt-12 sm:pt-16">
      <ProductGrid />
    </Section>
  );
}
