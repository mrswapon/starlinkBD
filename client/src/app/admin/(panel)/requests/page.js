import { Suspense } from 'react';
import RequestsView from '@/admin/components/ops/RequestsView';
import { Skeleton } from '@/admin/components/ui/Display';

// Admin pages render after a session check in the browser, so they can't be
// "instant" (prerendered). Opt out of Next's instant-navigation check (dev overlay error).
export const instant = false;

export const metadata = { title: 'Requests' };

export default function Page() {
  return (
    <Suspense fallback={<Skeleton className="h-96 rounded-xl" />}>
      <RequestsView />
    </Suspense>
  );
}
