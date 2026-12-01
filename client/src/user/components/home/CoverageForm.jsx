'use client';

import { useState } from 'react';

// Hero address form. Later: POST to the API as a coverage request (admin sees it).
export default function CoverageForm() {
  const [address, setAddress] = useState('');
  const [message, setMessage] = useState('');

  function handleSubmit(e) {
    e.preventDefault();
    const value = address.trim();
    setMessage(
      value
        ? `Thanks. We will check coverage for “${value}” and contact you.`
        : 'Enter your address to check coverage.'
    );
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
        className="mt-3 block w-full cursor-pointer rounded-lg bg-acc p-[17px] text-[1.05rem] font-bold text-accink transition-[filter] duration-250 hover:brightness-[.94]"
      >
        Get started
      </button>
      <p role="status" className="mt-3 min-h-[1.5em]">{message}</p>
    </form>
  );
}
