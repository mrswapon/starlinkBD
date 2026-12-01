import { footer } from '@/user/config/home';

export default function Footer() {
  return (
    <footer
      id="company"
      className="mt-auto flex flex-wrap justify-between gap-x-9 gap-y-3.5 px-[clamp(18px,8vw,160px)] py-9 text-[.9rem] text-mute"
    >
      <span>{footer.copyright}</span>
      <span>{footer.note}</span>
    </footer>
  );
}
