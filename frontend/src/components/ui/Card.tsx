import { clsx } from 'clsx';
import type { HTMLAttributes, ReactNode } from 'react';

interface CardProps extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
  title?: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  icon?: ReactNode;
}

export function Card({ title, description, action, icon, className, children, ...rest }: CardProps) {
  return (
    <section className={clsx('rounded-[22px] border border-line bg-surface p-4', className)} {...rest}>
      {(title || action) && (
        <header className="mb-3 flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-2.5">
            {icon && <span className="mt-0.5 text-accent-text">{icon}</span>}
            <div className="min-w-0">
              {title && <h2 className="text-[17px] font-extrabold text-ink">{title}</h2>}
              {description && <p className="mt-0.5 text-sm text-ink-2">{description}</p>}
            </div>
          </div>
          {action}
        </header>
      )}
      {children}
    </section>
  );
}
