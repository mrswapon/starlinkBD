import { Suspense } from 'react';
import RequestsView from '@/admin/components/ops/RequestsView';
import { Skeleton } from '@/admin/components/ui/Display';

export const metadata = { title: 'Requests' };

export default function Page() {
  return (
    <Suspense fallback={<Skeleton className="h-96 rounded-xl" />}>
      <RequestsView />
    </Suspense>
  );
}
