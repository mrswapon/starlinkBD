import Link from 'next/link';

// Minimal centered layout for user login / register (dark theme)
export default function AuthLayout({ children }) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center p-4">
      <Link href="/" className="mb-6 text-[1.25rem] font-bold tracking-[.38em]">STARLINK</Link>
      <div className="w-full max-w-md rounded-xl border border-line bg-card p-6 sm:p-8">{children}</div>
    </main>
  );
}
