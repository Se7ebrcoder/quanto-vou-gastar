import { clsx } from 'clsx';
import { useId, type ReactNode } from 'react';

interface FieldProps {
  label: string;
  hint?: ReactNode;
  error?: string;
  children: (props: { id: string; describedBy?: string; invalid: boolean }) => ReactNode;
  className?: string;
}

/** Rótulo + controle + dica/erro, com ligações de acessibilidade. */
export function Field({ label, hint, error, children, className }: FieldProps) {
  const id = useId();
  const messageId = `${id}-message`;
  return (
    <div className={clsx('flex flex-col gap-1.5', className)}>
      <label htmlFor={id} className="text-[13px] font-bold text-ink-2">
        {label}
      </label>
      {children({ id, describedBy: hint || error ? messageId : undefined, invalid: Boolean(error) })}
      {(error || hint) && (
        <p id={messageId} className={clsx('text-xs', error ? 'text-danger' : 'text-ink-3')}>
          {error ?? hint}
        </p>
      )}
    </div>
  );
}

export const inputClassName = (invalid = false) =>
  clsx(
    'min-h-12 w-full rounded-[14px] border-[1.5px] bg-surface px-4 text-base font-semibold text-ink placeholder:font-normal placeholder:text-ink-3',
    'transition-colors focus:outline-none focus:ring-2',
    invalid ? 'border-danger focus:ring-danger-soft' : 'border-line focus:border-accent focus:ring-accent-soft',
  );
