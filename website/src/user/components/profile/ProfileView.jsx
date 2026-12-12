'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/user/auth/useAuth';
import Avatar from '@/user/components/ui/Avatar';
import MyOrders from './MyOrders';
import { useT } from '@/shared/i18n/createI18n';

// Signed-in user's profile. Guests are sent to sign in (and come back here after).
// NOTE: real protection happens on the API; this redirect is only for UX.
export default function ProfileView() {
  const router = useRouter();
  const { status, user, logout } = useAuth();
  const t = useT();

  useEffect(() => {
    if (status === 'guest') router.replace('/login?next=/profile');
  }, [status, router]);

  if (status !== 'authenticated') {
    return <div className="h-64 animate-pulse rounded-2xl bg-card" aria-label={t('Loading profile')} />;
  }

  async function handleLogout() {
    await logout();
    router.push('/');
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-5 rounded-2xl border border-line bg-gradient-to-br from-[#16233a] to-card p-6 sm:flex-row sm:items-center sm:p-8">
        <Avatar name={user.name} size={72} />
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-2xl font-bold sm:text-3xl">{user.name}</h1>
          <p className="truncate text-mute">{user.email}</p>
        </div>
        <button type="button" onClick={handleLogout} className="self-start rounded-lg border border-red-300/40 px-5 py-2.5 font-medium text-red-300 hover:bg-white/5 sm:self-center">
          {t('Sign out')}
        </button>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <div className="rounded-2xl border border-line bg-card p-6">
          <h2 className="text-lg font-bold">{t('Account details')}</h2>
          <dl className="mt-4 space-y-3 text-sm">
            <Row label="Full name" value={user.name} />
            <Row label="Email" value={user.email} />
            <Row label="Phone / WhatsApp" value={user.phone || '—'} />
          </dl>
        </div>

        <div className="rounded-2xl border border-line bg-card p-6">
          <h2 className="text-lg font-bold">{t('My plan')}</h2>
          <p className="mt-4 text-mute">{t('You don’t have an active plan yet.')}</p>
          <Link href="/#plans" className="mt-5 inline-block rounded-lg bg-acc px-5 py-2.5 font-semibold text-accink hover:brightness-[.94]">
            {t('Choose a plan')}
          </Link>
        </div>

        <MyOrders email={user.email} />

        <div className="rounded-2xl border border-line bg-card p-6 md:col-span-2">
          <h2 className="text-lg font-bold">{t('Support requests')}</h2>
          <p className="mt-4 text-mute">{t('No requests yet. Need help?')}</p>
          <Link href="/#support" className="mt-5 inline-block font-semibold text-acc hover:underline">{t('Contact support')} →</Link>
        </div>
      </div>
    </div>
  );
}

function Row({ label, value }) {
  const t = useT();
  return (
    <div className="flex flex-col gap-0.5 border-b border-line pb-3 last:border-0 last:pb-0 sm:flex-row sm:justify-between">
      <dt className="text-mute">{t(label)}</dt>
      <dd className="font-medium break-words">{value}</dd>
    </div>
  );
}
