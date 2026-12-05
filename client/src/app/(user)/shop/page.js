import ShopSection from '@/user/components/shop/ShopSection';
import { SEED } from '@/shared/data/seed';

export const metadata = {
  title: 'Shop | StarlinkBD',
  description: SEED.settings.shopLead,
};

export default function ShopPage() {
  return <ShopSection />;
}
