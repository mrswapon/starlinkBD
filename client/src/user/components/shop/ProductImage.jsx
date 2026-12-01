import Image from 'next/image';
import { cn } from '@/shared/utils/cn';

// Uploaded product photo, or an illustrated placeholder per category (built-in category slugs)
const bg = {
  kits: 'radial-gradient(120% 90% at 70% 10%, #2a4466 0%, #142238 55%, #0d1522 100%)',
  routers: 'radial-gradient(120% 90% at 70% 10%, #3a3566 0%, #1b1a38 55%, #0d1522 100%)',
  mounts: 'radial-gradient(120% 90% at 70% 10%, #24504a 0%, #123029 55%, #0d1522 100%)',
  accessories: 'radial-gradient(120% 90% at 70% 10%, #5a4320 0%, #2c2112 55%, #0d1522 100%)',
};

const art = {
  kits: (
    <>
      <polygon points="40,62 100,48 160,62 100,76" fill="#efeae2" />
      <polygon points="40,62 100,76 100,81 40,66" fill="#bdb6aa" />
      <polygon points="160,62 100,76 100,81 160,66" fill="#d6cfc3" />
      <rect x="96" y="80" width="8" height="40" fill="#6b7480" />
      <rect x="78" y="118" width="44" height="6" rx="3" fill="#4b5563" />
    </>
  ),
  routers: (
    <>
      <rect x="72" y="40" width="56" height="84" rx="12" fill="#e9e6f5" />
      <rect x="72" y="40" width="56" height="84" rx="12" fill="url(#shine)" />
      <circle cx="100" cy="108" r="3" fill="#7a6ee0" />
    </>
  ),
  mounts: (
    <>
      <rect x="94" y="30" width="12" height="96" rx="3" fill="#9aa8bd" />
      <rect x="70" y="56" width="60" height="10" rx="3" fill="#cfd6e0" />
      <rect x="70" y="86" width="60" height="10" rx="3" fill="#cfd6e0" />
      <circle cx="76" cy="61" r="3" fill="#4b5563" /><circle cx="124" cy="61" r="3" fill="#4b5563" />
      <circle cx="76" cy="91" r="3" fill="#4b5563" /><circle cx="124" cy="91" r="3" fill="#4b5563" />
    </>
  ),
  accessories: (
    <>
      <path d="M60 110 C60 60, 140 60, 140 90 S 90 120, 100 70" stroke="#e7dccb" strokeWidth="7" fill="none" strokeLinecap="round" />
      <rect x="90" y="58" width="20" height="16" rx="3" fill="#f5b94a" />
    </>
  ),
};

// `src` overrides the cover (used by the product gallery)
export default function ProductImage({ product, src = product.cover, sizes, className, priority }) {
  const kind = product.category?.slug;
  return (
    <div className={cn('relative overflow-hidden bg-card', className)}>
      {src ? (
        <Image src={src} alt={product.name} fill sizes={sizes} priority={priority} unoptimized={src.startsWith('data:')} className="object-cover" />
      ) : (
        <div className="absolute inset-0" style={{ background: bg[kind] ?? bg.kits }} role="img" aria-label={product.name}>
          <svg viewBox="0 0 200 150" className="absolute inset-0 m-auto h-[70%] w-[70%]" aria-hidden="true">
            <defs>
              <linearGradient id="shine" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#fff" stopOpacity=".5" />
                <stop offset="1" stopColor="#fff" stopOpacity="0" />
              </linearGradient>
            </defs>
            <ellipse cx="100" cy="132" rx="54" ry="6" fill="#000" opacity=".35" />
            {art[kind] ?? art.kits}
          </svg>
        </div>
      )}
    </div>
  );
}
