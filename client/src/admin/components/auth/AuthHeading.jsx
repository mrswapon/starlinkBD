import Icon from '@/admin/components/ui/Icon';

export default function AuthHeading({ icon, title, children }) {
  return (
    <div className="mb-6">
      <span className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
        <Icon name={icon} size={24} />
      </span>
      <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
      {children && <p className="mt-1.5 text-slate-500">{children}</p>}
    </div>
  );
}
