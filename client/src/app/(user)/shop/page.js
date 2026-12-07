import ShopSection from '@/user/components/shop/ShopSection';
import { getPublicSettings } from '@/shared/lib/serverApi';

export async function generateMetadata() {
  const settings = await getPublicSettings();
  return { title: 'Shop | StarlinkBD', description: settings?.shopLead || 'Starlink kits, routers, mounts and accessories in Bangladesh.' };
}

export default function ShopPage() {
  return <ShopSection />;
}
