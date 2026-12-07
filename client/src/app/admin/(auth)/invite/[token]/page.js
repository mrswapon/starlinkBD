import AcceptInviteForm from '@/admin/components/auth/AcceptInviteForm';

// Admin pages render after a session check in the browser, so they can't be
// "instant" (prerendered). Opt out of Next's instant-navigation check (dev overlay error).
export const instant = false;

export const metadata = { title: 'Accept invite' };

// Loaded in the browser; Cache Components needs at least one prebuilt entry → placeholder.
export async function generateStaticParams() {
  return [{ token: 'invite' }];
}

export default async function Page({ params }) {
  const { token } = await params;
  return <AcceptInviteForm token={token} />;
}
