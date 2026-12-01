import Link from 'next/link';
import ProductImage from './ProductImage';
import { formatPrice, categoryLabel } from '@/user/config/shop';

export default function ProductCard({ product }) {
  return (
    <Link
      href={`/shop/${product.slug}`}
      className="group flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-card transition-colors hover:border-acc/50"
    >
      <div className="relative">
        <ProductImage
          product={product}
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
          className="aspect-[4/3] transition-transform duration-500 group-hover:scale-[1.03]"
        />
        {!product.inStock && (
          <span className="absolute top-3 left-3 rounded-full bg-black/60 px-2.5 py-1 text-xs font-semibold backdrop-blur">Out of stock</span>
        )}
      </div>
      <div className="flex flex-1 flex-col p-5">
        <span className="text-xs font-semibold tracking-wider text-mute uppercase">{categoryLabel(product.category)}</span>
        <h3 className="mt-1 text-lg font-bold">{product.name}</h3>
        <p className="mt-1.5 line-clamp-2 text-sm text-mute">{product.description}</p>
        <div className="mt-auto flex items-center justify-between gap-3 pt-5">
          <span className="text-xl font-bold">{formatPrice(product.price)}</span>
          <span className="text-sm font-semibold text-acc group-hover:underline">View →</span>
        </div>
      </div>
    </Link>
  );
}
