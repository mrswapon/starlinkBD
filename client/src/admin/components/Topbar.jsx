'use client';

export default function Topbar({ onMenuClick }) {
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-gray-200 bg-white px-4 sm:px-6">
      <button
        type="button"
        className="inline-flex h-11 w-11 items-center justify-center rounded-lg lg:hidden"
        aria-label="Open menu"
        onClick={onMenuClick}
      >
        <span className="text-2xl">☰</span>
      </button>
      <span className="text-sm text-gray-500">Admin</span>
      {/* TODO: admin profile menu + logout */}
    </header>
  );
}
