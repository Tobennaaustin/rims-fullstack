import { useEffect, useState, type ReactNode } from 'react';
import { LuSearch } from 'react-icons/lu';
import { cn } from '@/lib/utils';

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-espresso-900">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-espresso-900/55">{subtitle}</p>}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}

export function StatCard({
  label,
  value,
  icon,
  hint,
  tone = 'espresso',
}: {
  label: string;
  value: ReactNode;
  icon?: ReactNode;
  hint?: string;
  tone?: 'espresso' | 'ember' | 'basil' | 'amber';
}) {
  const tones = {
    espresso: 'text-espresso-900 bg-espresso-900/5',
    ember: 'text-ember-700 bg-ember-50',
    basil: 'text-basil-700 bg-basil-50',
    amber: 'text-amber-700 bg-amber-100',
  };
  return (
    <div className="card flex items-center gap-4 p-5">
      {icon && <div className={cn('flex h-11 w-11 items-center justify-center rounded-xl text-xl', tones[tone])}>{icon}</div>}
      <div className="min-w-0">
        <p className="truncate text-xs font-semibold uppercase tracking-wide text-espresso-900/50">{label}</p>
        <p className="font-display text-2xl font-bold leading-tight text-espresso-900">{value}</p>
        {hint && <p className="mt-0.5 text-xs text-espresso-900/45">{hint}</p>}
      </div>
    </div>
  );
}

/** Debounced search box. */
export function SearchInput({
  value,
  onChange,
  placeholder = 'Search…',
  className,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  className?: string;
}) {
  const [local, setLocal] = useState(value);
  useEffect(() => setLocal(value), [value]);
  useEffect(() => {
    const t = setTimeout(() => onChange(local), 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [local]);

  return (
    <div className={cn('relative', className)}>
      <LuSearch className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-espresso-900/40" />
      <input
        value={local}
        onChange={(e) => setLocal(e.target.value)}
        placeholder={placeholder}
        className="input-base pl-9"
      />
    </div>
  );
}
