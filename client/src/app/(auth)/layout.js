import Image from 'next/image';
import nightPhoto from '@/user/assets/hero-night.jpg';
import UserI18n from '@/user/i18n/UserI18n';
import { AuthAsideText, AuthTopBar } from '@/user/components/auth/AuthFrame';

// Sign in / Register: photo panel on desktop, form only on mobile
export default function AuthLayout({ children }) {
  return (
    <UserI18n>
    <main className="grid min-h-svh flex-1 lg:grid-cols-[1.1fr_1fr]">
      <aside className="relative hidden overflow-hidden lg:block">
        <Image src={nightPhoto} alt="" fill priority placeholder="blur" sizes="55vw" className="object-cover object-[0%_40%]" />
        <div className="absolute inset-0 bg-gradient-to-t from-bg via-bg/20 to-bg/40" />
        <div className="absolute inset-x-0 bottom-0 p-12">
          <AuthAsideText />
        </div>
      </aside>

      <div className="flex flex-col px-[clamp(18px,6vw,64px)] py-8">
        <AuthTopBar />
        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-md">{children}</div>
        </div>
      </div>
    </main>
    </UserI18n>
  );
}
