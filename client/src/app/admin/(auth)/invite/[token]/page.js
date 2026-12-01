import AcceptInviteForm from '@/admin/components/auth/AcceptInviteForm';

// Admin pages render after a session check in the browser, so they can't be
// "instant" (prerendered). Opt out of Next's instant-navigation check (dev overlay error).
export const instant = false;

export const metadata = { title: 'Accept invite' };

export async function generateStaticParams() {
  return [{ token: 'invite' }];
}

export default async function Page({ params }) {
  const { token } = await params;
  return <AcceptInviteForm token={token} />;
}
