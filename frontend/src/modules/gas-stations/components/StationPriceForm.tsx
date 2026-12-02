import { useState } from 'react';
import { DecimalInput } from '@/components/forms/DecimalInput';
import { Select } from '@/components/forms/Select';
import { Button } from '@/components/ui/Button';
import { FUEL_LABELS, FUEL_TYPES } from '@/modules/fuel/constants/fuel.constants';
import type { FuelType } from '@/modules/fuel/types/fuel.types';
import { validatePrice } from '@/modules/fuel/validators/fuel.validator';

interface StationPriceFormProps {
  onSubmit: (fuelType: FuelType, price: number) => Promise<void>;
  onCancel: () => void;
}

/** Registro manual de preço visto pelo usuário em um posto. */
export function StationPriceForm({ onSubmit, onCancel }: StationPriceFormProps) {
  const [fuelType, setFuelType] = useState<FuelType>('gasolina_comum');
  const [price, setPrice] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  return (
    <form
      className="mt-3 space-y-3 rounded-xl bg-slate-50 p-3 animate-fade-in"
      onSubmit={async (event) => {
        event.preventDefault();
        const issue = validatePrice(price);
        setError(issue);
        if (issue || price === null) return;
        setSaving(true);
        await onSubmit(fuelType, price);
        setSaving(false);
      }}
    >
      <div className="grid grid-cols-2 gap-2">
        <Select label="Combustível" value={fuelType} onChange={(e) => setFuelType(e.target.value as FuelType)} options={FUEL_TYPES.map((f) => ({ value: f, label: FUEL_LABELS[f] }))} />
        <DecimalInput label="Preço" prefix="R$" suffix="/L" value={price} onChange={setPrice} error={error ?? undefined} />
      </div>
      <div className="flex justify-end gap-2">
        <Button size="sm" variant="ghost" onClick={onCancel}>Cancelar</Button>
        <Button size="sm" type="submit" loading={saving}>Salvar preço</Button>
      </div>
    </form>
  );
}
