import AlertsView from '@/admin/components/ops/AlertsView';
import { RequireRole } from '@/admin/components/layout/AdminGuard';

// Admin pages render after a session check in the browser, so they can't be
// "instant" (prerendered). Opt out of Next's instant-navigation check (dev overlay error).
export const instant = false;

export const metadata = { title: 'Alerts' };

export default function Page() {
  return (
    <RequireRole roles={['super_admin']}>
      <AlertsView />
    </RequireRole>
  );
}
