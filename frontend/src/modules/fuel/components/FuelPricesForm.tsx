import { useState } from 'react';
import { Check, ClockArrowLeft } from 'lucide-react';
import { DecimalInput } from '@/components/forms/DecimalInput';
import { Button } from '@/components/ui/Button';
import { formatCurrency, formatDate } from '@/utils/format';
import { FUEL_COLORS, FUEL_LABELS, FUEL_TYPES } from '../constants/fuel.constants';
import { useFuelPricesStore } from '../store/fuel-prices.store';
import type { FuelType } from '../types/fuel.types';
import { validatePrice } from '../validators/fuel.validator';

/** Configuração manual dos preços por litro, com histórico dos valores informados. */
export function FuelPricesForm() {
  const prices = useFuelPricesStore((s) => s.prices);
  const setPrice = useFuelPricesStore((s) => s.setPrice);
  const [drafts, setDrafts] = useState<Partial<Record<FuelType, number | null>>>({});
  const [saved, setSaved] = useState(false);
  const [openHistory, setOpenHistory] = useState<FuelType | null>(null);

  const valueOf = (fuel: FuelType) => (fuel in drafts ? (drafts[fuel] ?? null) : (prices[fuel]?.price ?? null));
  const errors = Object.fromEntries(
    FUEL_TYPES.filter((fuel) => fuel in drafts && drafts[fuel] !== null).map((fuel) => [fuel, validatePrice(valueOf(fuel))]),
  ) as Partial<Record<FuelType, string | null>>;
  const hasErrors = Object.values(errors).some(Boolean);
  const dirty = Object.keys(drafts).length > 0;

  async function handleSave() {
    for (const fuel of FUEL_TYPES) {
      const value = drafts[fuel];
      if (value !== undefined && value !== null) await setPrice(fuel, value);
    }
    setDrafts({});
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        void handleSave();
      }}
    >
      <div className="overflow-hidden rounded-[20px] border border-line bg-surface">
        {FUEL_TYPES.map((fuel) => {
          const record = prices[fuel];
          return (
            <div key={fuel} className="relative flex flex-col gap-1 border-b border-line py-3.5 pr-3.5 pl-8 last:border-b-0">
              <span className={`absolute top-[21px] left-3.5 size-2.5 rounded-full ${FUEL_COLORS[fuel]}`} aria-hidden />
              <DecimalInput
                label={FUEL_LABELS[fuel]}
                prefix="R$"
                suffix="/L"
                placeholder="0,00"
                value={valueOf(fuel)}
                onChange={(value) => setDrafts((d) => ({ ...d, [fuel]: value }))}
                error={errors[fuel] ?? undefined}
                hint={record ? `Atualizado em ${formatDate(record.updatedAt)}` : 'Ainda não informado'}
              />
              {record && record.history.length > 1 && (
                <button
                  type="button"
                  className="mt-1 inline-flex items-center gap-1 self-start text-xs font-bold text-accent-text"
                  onClick={() => setOpenHistory(openHistory === fuel ? null : fuel)}
                  aria-expanded={openHistory === fuel}
                >
                  <ClockArrowLeft size={12} /> Histórico ({record.history.length})
                </button>
              )}
              {openHistory === fuel && record && (
                <ul className="mt-1 space-y-1 text-xs text-ink-2">
                  {record.history.map((entry) => (
                    <li key={entry.informedAt} className="flex justify-between">
                      <span>{formatDate(entry.informedAt)}</span>
                      <span className="tabular-nums">{formatCurrency(entry.price)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      </div>
      <p className="text-xs text-ink-3">
        Os preços são informados por você e ficam salvos apenas neste dispositivo. Confira o valor na bomba antes de abastecer.
      </p>
      <Button type="submit" size="lg" fullWidth disabled={!dirty || hasErrors} icon={saved ? <Check size={16} /> : undefined}>
        {saved ? 'Preços salvos' : 'Salvar preços'}
      </Button>
    </form>
  );
}
