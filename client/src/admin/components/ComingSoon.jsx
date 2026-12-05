'use client';

import { Card, EmptyState, PageHeader, Badge } from '@/admin/components/ui/Display';
import { useT } from '@/shared/i18n/createI18n';

// Placeholder for modules that are built in a later phase (see plan.md §7)
export default function ComingSoon({ title, description, icon, phase, features = [] }) {
  const t = useT();
  return (
    <>
      <PageHeader title={t(title)} description={t(description)} />
      <Card bodyClassName="p-0">
        <EmptyState
          icon={icon}
          title={t('{title} is coming in Phase {phase}', { title: t(title), phase })}
          description={t('The layout, navigation and sign-in are ready. This screen gets built next.')}
          action={
            features.length > 0 && (
              <ul className="flex max-w-xl flex-wrap justify-center gap-2">
                {features.map((f) => <li key={f}><Badge tone="gray">{t(f)}</Badge></li>)}
              </ul>
            )
          }
        />
      </Card>
    </>
  );
}
