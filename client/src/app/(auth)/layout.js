import Link from 'next/link';

// Minimal centered layout for login / register
export default function AuthLayout({ children }) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center bg-gray-50 p-4">
      <Link href="/" className="mb-6 text-xl font-bold">StarlinkBD</Link>
      <div className="w-full max-w-md rounded-xl bg-white p-6 shadow sm:p-8">{children}</div>
    </main>
  );
}
