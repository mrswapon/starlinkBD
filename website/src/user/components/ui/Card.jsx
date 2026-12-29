import { cn } from '@/shared/utils/cn';

export function CardGrid({ children }) {
  return <div className="grid grid-cols-[repeat(auto-fit,minmax(250px,1fr))] gap-5">{children}</div>;
}

export default function Card({ title, text, className, children }) {
  return (
    <div className={cn('rounded-xl border border-line bg-card p-[26px]', className)}>
      <h3 className="mb-2 text-[1.2rem] font-bold">{title}</h3>
      {text && <p className="text-mute">{text}</p>}
      {children}
    </div>
  );
}
