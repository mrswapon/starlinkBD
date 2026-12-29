import LoginForm from '@/admin/components/auth/LoginForm';

// Admin pages render after a session check in the browser, so they can't be
// "instant" (prerendered). Opt out of Next's instant-navigation check (dev overlay error).
export const instant = false;

export const metadata = { title: 'Sign in' };

export default function AdminLoginPage() {
  return <LoginForm />;
}
