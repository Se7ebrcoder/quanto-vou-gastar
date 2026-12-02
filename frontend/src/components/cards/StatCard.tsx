import { clsx } from 'clsx';
import type { ReactNode } from 'react';

interface StatCardProps {
  label: string;
  value: ReactNode;
  icon?: ReactNode;
  hint?: ReactNode;
  className?: string;
}

export function StatCard({ label, value, icon, hint, className }: StatCardProps) {
  return (
    <div className={clsx('flex flex-col gap-0.5 rounded-2xl bg-surface-2 px-3.5 py-3', className)}>
      <div className="flex items-center gap-1.5 text-xs font-semibold text-ink-3">
        {icon}
        {label}
      </div>
      <div className="text-[17px] font-extrabold text-ink">{value}</div>
      {hint && <div className="text-[11.5px] text-ink-3">{hint}</div>}
    </div>
  );
}
