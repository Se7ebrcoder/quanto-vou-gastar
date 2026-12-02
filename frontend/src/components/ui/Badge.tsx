import { clsx } from 'clsx';
import type { ReactNode } from 'react';

type Tone = 'neutral' | 'brand' | 'success' | 'warning' | 'danger' | 'outline';

const tones: Record<Tone, string> = {
  neutral: 'bg-surface-2 text-ink-2',
  brand: 'bg-accent-soft text-accent-text',
  success: 'bg-accent-soft text-accent-text',
  warning: 'bg-orange-soft text-orange',
  danger: 'bg-danger-soft text-danger',
  outline: 'bg-surface text-accent-text border border-accent',
};

export function Badge({ tone = 'neutral', children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return (
    <span className={clsx('inline-flex items-center gap-1 rounded-lg px-[7px] py-0.5 text-[11px] font-extrabold', tones[tone], className)}>
      {children}
    </span>
  );
}
