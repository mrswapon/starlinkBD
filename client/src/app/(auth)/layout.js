import Image from 'next/image';
import Link from 'next/link';
import nightPhoto from '@/user/assets/hero-night.jpg';

// Sign in / Register: photo panel on desktop, form only on mobile
export default function AuthLayout({ children }) {
  return (
    <main className="grid min-h-svh flex-1 lg:grid-cols-[1.1fr_1fr]">
      <aside className="relative hidden overflow-hidden lg:block">
        <Image src={nightPhoto} alt="" fill priority placeholder="blur" sizes="55vw" className="object-cover object-[0%_40%]" />
        <div className="absolute inset-0 bg-gradient-to-t from-bg via-bg/20 to-bg/40" />
        <div className="absolute inset-x-0 bottom-0 p-12">
          <p className="max-w-md text-4xl leading-tight font-bold">Fast internet, anywhere in Bangladesh.</p>
          <p className="mt-3 max-w-md text-mute">Homes, businesses, ships and remote sites — one account to order, track and get support.</p>
        </div>
      </aside>

      <div className="flex flex-col px-[clamp(18px,6vw,64px)] py-8">
        <div className="flex items-center justify-between">
          <Link href="/" className="text-[1.25rem] font-bold tracking-[.38em]">STARLINK</Link>
          <Link href="/" className="text-sm text-mute hover:text-ink">← Back to home</Link>
        </div>
        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-md">{children}</div>
        </div>
      </div>
    </main>
  );
}
