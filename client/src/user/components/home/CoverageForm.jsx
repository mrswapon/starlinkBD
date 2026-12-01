'use client';

import { useState } from 'react';
import { submitCoverageRequest } from '@/shared/services/opsService';
import { useAuth } from '@/user/auth/useAuth';

// Hero address form -> coverage check (Admin → Requests). Phase 4: POST /api/v1/coverage-requests
export default function CoverageForm() {
  const [address, setAddress] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const { user } = useAuth();

  async function handleSubmit(e) {
    e.preventDefault();
    const value = address.trim();
    if (!value) return setMessage('Enter your address to check coverage.');
    setBusy(true);
    try {
      await submitCoverageRequest({ address: value, email: user?.email ?? '' });
      setMessage(`Thanks. We will check coverage for “${value}” and contact you.`);
      setAddress('');
    } catch {
      setMessage('Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <label htmlFor="addr" className="sr-only">Address</label>
      <input
        id="addr"
        value={address}
        onChange={(e) => setAddress(e.target.value)}
        placeholder="Address"
        autoComplete="street-address"
        className="block w-full rounded-lg border border-white/50 bg-white/16 px-[18px] py-[19px] text-[1.05rem] text-white backdrop-blur-[10px] transition-colors duration-300 placeholder:text-white/80 focus:border-white focus:bg-white/24 focus:outline-none"
      />
      <button
        type="submit"
        disabled={busy}
        className="mt-3 block w-full cursor-pointer rounded-lg bg-acc p-[17px] text-[1.05rem] font-bold text-accink transition-[filter] duration-250 hover:brightness-[.94]"
      >
        Get started
      </button>
      <p role="status" className="mt-3 min-h-[1.5em]">{message}</p>
    </form>
  );
}
