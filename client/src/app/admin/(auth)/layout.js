// Admin sign-in pages: centered card on a light background
export default function AdminAuthLayout({ children }) {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center px-4 py-10">
      <div className="mb-6 flex items-center gap-2.5">
        <span className="font-bold tracking-[.3em] text-slate-900">STARLINK</span>
        <span className="rounded bg-acc px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-accink uppercase">Admin</span>
      </div>
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">{children}</div>
      <p className="mt-6 max-w-md text-center text-xs text-slate-500">Authorized staff only. Sign-in activity is recorded.</p>
    </main>
  );
}
