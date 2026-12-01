'use client';

import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useAdminAuth } from '@/admin/auth/useAdminAuth';
import { useAdminHref } from '@/admin/context/AdminPathContext';
import { EmptyState } from '@/admin/components/ui/Display';
import Button from '@/admin/components/ui/Button';
import { Spinner } from '@/admin/components/ui/Button';

// Signed-out admins go to the admin login (and come back here after).
// UX only — every admin API route checks the session + role on the server.
export default function AdminGuard({ children }) {
  const { status } = useAdminAuth();
  const router = useRouter();
  const pathname = usePathname();
  const href = useAdminHref();

  useEffect(() => {
    if (status === 'guest') router.replace(`${href('/login')}?next=${encodeURIComponent(pathname)}`);
  }, [status, router, pathname, href]);

  if (status !== 'authenticated') {
    return (
      <div className="flex min-h-svh items-center justify-center gap-3 text-slate-500" role="status">
        <Spinner className="h-5 w-5" /> Checking your session…
      </div>
    );
  }
  return children;
}

// Shows children only to the given roles
export function RequireRole({ roles, children }) {
  const { hasRole } = useAdminAuth();
  const href = useAdminHref();
  if (hasRole(...roles)) return children;
  return (
    <EmptyState
      icon="lock"
      title="You don’t have access to this page"
      description="Ask a super admin if you need access."
      action={<Button href={href()} variant="secondary">Back to dashboard</Button>}
    />
  );
}
