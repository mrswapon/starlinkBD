'use client';

import Link from 'next/link';
import { useAuth } from '@/user/auth/useAuth';

// Hero call-to-action: guests -> Sign in; already signed in -> Shop
export default function GetStarted() {
  const { status } = useAuth();
  const href = status === 'authenticated' ? '/shop' : '/login';

  return (
    <Link
      href={href}
      className="block w-full rounded-lg bg-acc p-[17px] text-center text-[1.05rem] font-bold text-accink transition-[filter] duration-250 hover:brightness-[.94]"
    >
      Get started
    </Link>
  );
}
