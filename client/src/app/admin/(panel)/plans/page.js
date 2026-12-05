import PlansManager from '@/admin/components/content/PlansManager';

// Admin pages render after a session check in the browser, so they can't be
// "instant" (prerendered). Opt out of Next's instant-navigation check (dev overlay error).
export const instant = false;

export const metadata = { title: 'Plans' };

export default function Page() {
  return <PlansManager />;
}
