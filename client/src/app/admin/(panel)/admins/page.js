import AdminsView from '@/admin/components/ops/AdminsView';
import { RequireRole } from '@/admin/components/layout/AdminGuard';

export const metadata = { title: 'Admins' };

export default function Page() {
  return (
    <RequireRole roles={['super_admin']}>
      <AdminsView />
    </RequireRole>
  );
}
