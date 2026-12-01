import { Card, EmptyState, PageHeader, Badge } from '@/admin/components/ui/Display';

// Placeholder for modules that are built in a later phase (see plan.md §7)
export default function ComingSoon({ title, description, icon, phase, features = [] }) {
  return (
    <>
      <PageHeader title={title} description={description} />
      <Card bodyClassName="p-0">
        <EmptyState
          icon={icon}
          title={`${title} is coming in Phase ${phase}`}
          description="The layout, navigation and sign-in are ready. This screen gets built next."
          action={
            features.length > 0 && (
              <ul className="flex max-w-xl flex-wrap justify-center gap-2">
                {features.map((f) => <li key={f}><Badge tone="gray">{f}</Badge></li>)}
              </ul>
            )
          }
        />
      </Card>
    </>
  );
}
