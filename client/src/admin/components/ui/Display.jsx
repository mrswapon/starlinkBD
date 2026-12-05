import Icon from './Icon';
import { cn } from '@/shared/utils/cn';

// Small presentational pieces: Badge, Card, Skeleton, EmptyState, PageHeader, Alert

const BADGE = {
  gray: 'bg-slate-100 text-slate-700 ring-slate-200',
  green: 'bg-green-50 text-green-700 ring-green-200',
  amber: 'bg-amber-50 text-amber-800 ring-amber-200',
  red: 'bg-red-50 text-red-700 ring-red-200',
  blue: 'bg-blue-50 text-blue-700 ring-blue-200',
};

export function Badge({ tone = 'gray', children, className }) {
  return <span className={cn('inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset', BADGE[tone], className)}>{children}</span>;
}

export function Card({ title, description, actions, className, bodyClassName, children }) {
  return (
    <section className={cn('rounded-xl border border-slate-200 bg-white shadow-sm', className)}>
      {(title || actions) && (
        <header className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <div>
            {title && <h2 className="font-semibold text-slate-900">{title}</h2>}
            {description && <p className="mt-0.5 text-sm text-slate-500">{description}</p>}
          </div>
          {actions}
        </header>
      )}
      {/* bodyClassName replaces the default padding (e.g. 'p-0' for edge-to-edge tables) */}
      <div className={bodyClassName ?? 'p-5'}>{children}</div>
    </section>
  );
}

export function Skeleton({ className }) {
  return <div aria-hidden="true" className={cn('animate-pulse rounded-md bg-slate-200', className)} />;
}

export function EmptyState({ icon = 'inbox', title, description, action, className }) {
  return (
    <div className={cn('flex flex-col items-center px-6 py-12 text-center', className)}>
      <span className="mb-4 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
        <Icon name={icon} size={26} />
      </span>
      <p className="text-lg font-semibold text-slate-900">{title}</p>
      {description && <p className="mt-1 max-w-md text-slate-500">{description}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export function PageHeader({ title, description, actions }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-2xl font-bold text-slate-900 sm:text-[1.7rem]">{title}</h1>
        {description && <p className="mt-1 text-slate-500">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

const ALERT = {
  info: ['bg-blue-50 text-blue-800 ring-blue-200', 'info'],
  success: ['bg-green-50 text-green-800 ring-green-200', 'check'],
  warning: ['bg-amber-50 text-amber-900 ring-amber-200', 'alert'],
  error: ['bg-red-50 text-red-800 ring-red-200', 'alert'],
};

export function Alert({ tone = 'info', title, children, className }) {
  const [cls, icon] = ALERT[tone];
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={cn('flex gap-3 rounded-lg p-3.5 text-sm ring-1 ring-inset', cls, className)}>
      <Icon name={icon} size={18} className="mt-0.5 shrink-0" />
      <div>
        {title && <p className="font-semibold">{title}</p>}
        {children}
      </div>
    </div>
  );
}
