import AdminGuard from '@/admin/components/layout/AdminGuard';
import AdminShell from '@/admin/components/layout/AdminShell';

// Every signed-in admin page: session check + sidebar/topbar
export default function PanelLayout({ children }) {
  return (
    <AdminGuard>
      <AdminShell>{children}</AdminShell>
    </AdminGuard>
  );
}
