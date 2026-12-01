import AcceptInviteForm from '@/admin/components/auth/AcceptInviteForm';

export const metadata = { title: 'Accept invite' };

export async function generateStaticParams() {
  return [{ token: 'invite' }];
}

export default async function Page({ params }) {
  const { token } = await params;
  return <AcceptInviteForm token={token} />;
}
