import { Minus, Plus } from 'lucide-react';

interface StepperProps {
  label: string;
  description?: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  /** Nome acessível dos botões (padrão: o rótulo). */
  ariaName?: string;
}

/** Contador inteiro com botões grandes (44px), adequado para toque. */
export function Stepper({ label, description, value, onChange, min = 0, max = 99, ariaName }: StepperProps) {
  const clamp = (n: number) => Math.min(max, Math.max(min, n));
  const name = (ariaName ?? label).toLowerCase();
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="flex flex-col gap-0.5">
        <span className="text-[15px] font-bold text-ink">{label}</span>
        {description && <span className="text-[12.5px] text-ink-3">{description}</span>}
      </span>
      <div className="flex items-center rounded-[14px] bg-surface-2 p-[3px]">
        <button
          type="button"
          aria-label={`Diminuir ${name}`}
          onClick={() => onChange(clamp(value - 1))}
          disabled={value <= min}
          className="grid size-11 place-items-center rounded-[11px] text-ink-2 disabled:opacity-40"
        >
          <Minus size={18} strokeWidth={2.4} />
        </button>
        <output aria-live="polite" className="w-7 text-center text-lg font-extrabold">
          {value}
        </output>
        <button
          type="button"
          aria-label={`Aumentar ${name}`}
          onClick={() => onChange(clamp(value + 1))}
          disabled={value >= max}
          className="grid size-11 place-items-center rounded-[11px] bg-surface text-accent-text shadow-[0_1px_3px_var(--color-shadow)] disabled:opacity-40"
        >
          <Plus size={18} strokeWidth={2.4} />
        </button>
      </div>
    </div>
  );
}
