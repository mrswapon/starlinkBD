import AdminShell from '@/admin/components/AdminShell';

// Every admin page except login gets the sidebar + topbar
export default function PanelLayout({ children }) {
  return <AdminShell>{children}</AdminShell>;
}
