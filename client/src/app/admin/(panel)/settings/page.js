import SettingsForm from '@/admin/components/content/SettingsForm';

// Admin pages render after a session check in the browser, so they can't be
// "instant" (prerendered). Opt out of Next's instant-navigation check (dev overlay error).
export const instant = false;

export const metadata = { title: 'Site settings' };

export default function Page() {
  return <SettingsForm />;
}
