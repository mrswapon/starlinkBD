'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/user/auth/useAuth';
import { useCart } from '@/user/cart/cartStore';
import { formatPrice } from '@/shared/utils/format';
import Placeholder from '@/shared/components/Placeholder';

// Checkout needs an account. Guests sign in and come straight back here.
// The checkout form itself (address, delivery, payment) is the next step.
export default function CheckoutGate() {
  const router = useRouter();
  const { status, user } = useAuth();
  const { ready, lines, subtotal } = useCart();

  useEffect(() => {
    if (status === 'guest') router.replace('/login?next=/checkout');
  }, [status, router]);

  if (status !== 'authenticated' || !ready) {
    return <div className="h-64 animate-pulse rounded-2xl bg-card" aria-label="Loading checkout" />;
  }

  if (!lines.length) {
    return (
      <div className="rounded-2xl border border-line bg-card p-8 text-center">
        <p className="text-lg font-bold">Your cart is empty</p>
        <Link href="/shop" className="mt-4 inline-block font-semibold text-acc hover:underline">Go to shop →</Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Placeholder
        title={`Checkout for ${user.name.split(' ')[0]}`}
        description={`${lines.length} product${lines.length > 1 ? 's' : ''} · subtotal ${formatPrice(subtotal)}. Delivery address, installation and payment come in the next step.`}
      />
      <Link href="/cart" className="inline-block font-semibold text-acc hover:underline">← Back to cart</Link>
    </div>
  );
}
