import { clsx } from 'clsx';

export interface SegmentOption<T extends string> {
  value: T;
  label: string;
}

interface SegmentedControlProps<T extends string> {
  options: SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  label: string;
  /** "ink": item ativo escuro (filtros da tela de postos). */
  tone?: 'surface' | 'ink';
}

export function SegmentedControl<T extends string>({ options, value, onChange, label, tone = 'surface' }: SegmentedControlProps<T>) {
  return (
    <div role="radiogroup" aria-label={label} className={clsx('grid auto-cols-fr grid-flow-col gap-1', tone === 'surface' && 'rounded-[14px] bg-surface-2 p-1')}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(option.value)}
            className={clsx(
              'min-h-10 rounded-[10px] px-1 text-[13px] font-bold transition-all duration-200',
              tone === 'surface'
                ? selected
                  ? 'bg-surface text-accent-text shadow-[0_1px_4px_var(--color-shadow)]'
                  : 'text-ink-2 hover:text-ink'
                : selected
                  ? 'bg-ink text-bg'
                  : 'bg-surface-2 text-ink-2',
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
