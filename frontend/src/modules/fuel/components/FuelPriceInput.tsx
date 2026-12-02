import { useState } from 'react';
import { DecimalInput } from '@/components/forms/DecimalInput';
import { formatDate } from '@/utils/format';
import { FUEL_LABELS } from '../constants/fuel.constants';
import { useFuelPricesStore } from '../store/fuel-prices.store';
import type { FuelType } from '../types/fuel.types';
import { validatePrice } from '../validators/fuel.validator';

/**
 * Campo de preço por litro ligado ao preço salvo do combustível.
 * Atualiza os cálculos enquanto o usuário digita e registra no histórico ao sair do campo.
 */
export function FuelPriceInput({ fuelType, label }: { fuelType: FuelType; label?: string }) {
  const record = useFuelPricesStore((s) => s.prices[fuelType]);
  const setPrice = useFuelPricesStore((s) => s.setPrice);
  const [error, setError] = useState<string | null>(null);

  return (
    <DecimalInput
      label={label ?? `Preço do litro · ${FUEL_LABELS[fuelType]}`}
      prefix="R$"
      suffix="/litro"
      size={label ? 'md' : 'lg'}
      placeholder="0,00"
      value={record?.price ?? null}
      error={error ?? undefined}
      onChange={(value) => {
        const issue = value === null ? null : validatePrice(value);
        setError(issue);
        if (value !== null && !issue) void setPrice(fuelType, value, false);
      }}
      onCommit={(value) => {
        if (value !== null && !validatePrice(value)) void setPrice(fuelType, value, true);
      }}
      hint={
        record
          ? `Informado por você em ${formatDate(record.updatedAt)}. Fica salvo para as próximas simulações.`
          : 'Informe o preço que você vai pagar. Fica salvo para as próximas simulações.'
      }
    />
  );
}
