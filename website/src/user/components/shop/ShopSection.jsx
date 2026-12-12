'use client';

import Section from '@/user/components/ui/Section';
import ProductGrid from './ProductGrid';
import { useSettings } from '@/shared/services/contentService';
import { useLang } from '@/shared/i18n/createI18n';

// Shop page heading (Admin → Site settings → Shop page) + product grid
export default function ShopSection() {
  const { settings } = useSettings({ lang: useLang() });
  return (
    <Section level={1} title={settings.shopTitle} lead={settings.shopLead} className="pt-12 sm:pt-16">
      <ProductGrid />
    </Section>
  );
}
