import { clsx } from 'clsx';

interface ToggleProps {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

/** Alternância em que a linha inteira é tocável (switch 52×32). */
export function Toggle({ label, description, checked, onChange }: ToggleProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className="flex w-full items-center justify-between gap-3 text-left"
    >
      <span className="flex flex-col gap-0.5">
        <span className="text-[15px] font-bold text-ink">{label}</span>
        {description && <span className="text-[12.5px] text-ink-3">{description}</span>}
      </span>
      <span className={clsx('h-8 w-[52px] shrink-0 rounded-2xl p-[3px] transition-colors duration-200', checked ? 'bg-accent' : 'bg-line')}>
        <span
          className={clsx(
            'block size-[26px] rounded-full bg-[#fff] shadow-[0_1px_3px_rgba(0,0,0,.25)] transition-transform duration-200',
            checked && 'translate-x-5',
          )}
        />
      </span>
    </button>
  );
}
