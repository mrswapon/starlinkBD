import Link from 'next/link';
import Icon from './Icon';
import { cn } from '@/shared/utils/cn';

const VARIANTS = {
  primary: 'bg-acc text-accink shadow-sm hover:brightness-95',
  secondary: 'border border-slate-300 bg-white text-slate-800 shadow-sm hover:bg-slate-50',
  ghost: 'text-slate-700 hover:bg-slate-100',
  danger: 'bg-red-600 text-white shadow-sm hover:bg-red-700',
};
const SIZES = {
  sm: 'h-9 gap-1.5 px-3 text-sm',
  md: 'h-11 gap-2 px-4',
  lg: 'h-12 gap-2 px-6 text-[1.05rem]',
};

export function Spinner({ className }) {
  return <span aria-hidden="true" className={cn('inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent', className)} />;
}

// <Button>, or <Button href="..."> for a link styled as a button
export default function Button({ variant = 'primary', size = 'md', icon, loading, disabled, href, className, children, type = 'button', ...props }) {
  const cls = cn(
    'inline-flex shrink-0 cursor-pointer items-center justify-center rounded-lg font-semibold whitespace-nowrap transition disabled:cursor-not-allowed disabled:opacity-60',
    VARIANTS[variant],
    SIZES[size],
    className
  );
  const content = (
    <>
      {loading ? <Spinner /> : icon && <Icon name={icon} size={size === 'sm' ? 16 : 18} />}
      {children}
    </>
  );
  if (href) return <Link href={href} className={cls} {...props}>{content}</Link>;
  return (
    <button type={type} className={cls} disabled={disabled || loading} aria-busy={loading || undefined} {...props}>
      {content}
    </button>
  );
}
