import { useState } from 'react';
import { parseDecimal, toInputValue } from '@/utils/format';
import { Field, inputClassName } from './Field';

interface DecimalInputProps {
  label: string;
  value: number | null;
  onChange: (value: number | null) => void;
  /** Chamado quando o usuário sai do campo com um valor válido. */
  onCommit?: (value: number | null) => void;
  suffix?: string;
  prefix?: string;
  hint?: string;
  error?: string;
  placeholder?: string;
  min?: number;
  className?: string;
  /** "lg": campo de destaque (54px, valor 20/800), como o preço do litro. */
  size?: 'md' | 'lg';
}

/** Campo numérico com vírgula decimal (padrão brasileiro) e validação de mínimo. */
export function DecimalInput({
  label,
  value,
  onChange,
  onCommit,
  suffix,
  prefix,
  hint,
  error,
  placeholder,
  min,
  className,
  size = 'md',
}: DecimalInputProps) {
  const [text, setText] = useState(toInputValue(value));
  const [syncedValue, setSyncedValue] = useState(value);

  // Sincroniza quando o valor muda por fora (ex.: troca de veículo), sem efeito colateral.
  if (value !== syncedValue) {
    setSyncedValue(value);
    if (parseDecimal(text) !== value) setText(toInputValue(value));
  }

  const parsed = parseDecimal(text);
  const localError =
    text.trim() && parsed === null
      ? 'Número inválido.'
      : parsed !== null && min !== undefined && parsed < min
        ? `O valor mínimo é ${toInputValue(min)}.`
        : undefined;

  return (
    <Field label={label} hint={hint} error={error ?? localError} className={className}>
      {({ id, describedBy, invalid }) => (
        <div className="relative flex items-center">
          {prefix && <span className="pointer-events-none absolute left-4 font-bold text-ink-3">{prefix}</span>}
          <input
            id={id}
            inputMode="decimal"
            autoComplete="off"
            aria-describedby={describedBy}
            aria-invalid={invalid}
            placeholder={placeholder}
            value={text}
            onChange={(event) => {
              setText(event.target.value);
              onChange(parseDecimal(event.target.value));
            }}
            onBlur={() => onCommit?.(parseDecimal(text))}
            className={inputClassName(invalid) + (prefix ? ' pl-11' : '') + (suffix ? ' pr-16' : '') + (size === 'lg' ? ' min-h-[54px] text-xl font-extrabold' : '')}
          />
          {suffix && <span className="pointer-events-none absolute right-4 font-semibold text-ink-3">{suffix}</span>}
        </div>
      )}
    </Field>
  );
}
