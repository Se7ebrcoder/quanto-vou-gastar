import { clsx } from 'clsx';
import { TriangleExclamationPoint, Info, WifiOff, CircleX } from 'lucide-react';
import type { ReactNode } from 'react';

type Tone = 'info' | 'warning' | 'error' | 'offline';

const styles: Record<Tone, { box: string; Icon: typeof Info }> = {
  info: { box: 'bg-accent-soft text-accent-text', Icon: Info },
  warning: { box: 'bg-orange-soft text-ink [&_svg]:text-orange', Icon: TriangleExclamationPoint },
  error: { box: 'bg-danger-soft text-danger', Icon: CircleX },
  offline: { box: 'bg-surface-2 text-ink-2', Icon: WifiOff },
};

export function Alert({ tone = 'info', title, children, action }: { tone?: Tone; title?: string; children?: ReactNode; action?: ReactNode }) {
  const { box, Icon } = styles[tone];
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={clsx('flex gap-3 rounded-xl p-3 text-[13.5px] animate-fade-in', box)}>
      <Icon size={18} className="mt-0.5 shrink-0" aria-hidden />
      <div className="min-w-0 flex-1">
        {title && <p className="font-bold">{title}</p>}
        {children && <div className={title ? 'mt-0.5' : undefined}>{children}</div>}
      </div>
      {action}
    </div>
  );
}
