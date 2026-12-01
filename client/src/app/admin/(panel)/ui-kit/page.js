import UiKitShowcase from '@/admin/components/UiKitShowcase';

// Admin pages render after a session check in the browser, so they can't be
// "instant" (prerendered). Opt out of Next's instant-navigation check (dev overlay error).
export const instant = false;

export const metadata = { title: 'UI kit' };

export default function UiKitPage() {
  return <UiKitShowcase />;
}
