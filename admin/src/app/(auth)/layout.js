import AuthFrame from '@/admin/components/auth/AuthFrame';

// Admin sign-in pages: centered card on a light background (+ language switch)
export default function AdminAuthLayout({ children }) {
  return <AuthFrame>{children}</AuthFrame>;
}
