import { useState } from 'react';
import { ChevronDown, Receipt } from 'lucide-react';
import { DecimalInput } from '@/components/forms/DecimalInput';
import { Stepper } from '@/components/forms/Stepper';
import { Toggle } from '@/components/forms/Toggle';
import { Button } from '@/components/ui/Button';
import { formatCurrency } from '@/utils/format';
import { MAX_PASSENGERS, totalExpenses } from '../calculations/cost-split';
import type { AdditionalExpenses } from '../types/passengers.types';

const EXPENSE_FIELDS: Array<{ key: keyof AdditionalExpenses; label: string }> = [
  { key: 'tolls', label: 'Pedágios' },
  { key: 'parking', label: 'Estacionamento' },
  { key: 'food', label: 'Alimentação' },
  { key: 'other', label: 'Outras despesas' },
];

interface PassengersSectionProps {
  passengers: number;
  includeDriver: boolean;
  expenses: AdditionalExpenses;
  onPassengersChange: (value: number) => void;
  onIncludeDriverChange: (value: boolean) => void;
  onExpenseChange: (key: keyof AdditionalExpenses, value: number) => void;
  /** Pedágio estimado pelo Google para as rotas selecionadas (quando disponível). */
  suggestedTolls?: number | null;
}

/** Passo "Passageiros": quantas pessoas, inclusão do motorista e despesas adicionais (acordeão). */
export function PassengersSection({
  passengers,
  includeDriver,
  expenses,
  onPassengersChange,
  onIncludeDriverChange,
  onExpenseChange,
  suggestedTolls,
}: PassengersSectionProps) {
  const total = totalExpenses(expenses);
  const [open, setOpen] = useState(total > 0);
  const participants = passengers + (includeDriver ? 1 : 0);

  return (
    <div className="flex flex-col gap-3.5">
      <Stepper
        label="Passageiros"
        description="Além do motorista"
        ariaName="passageiros (além do motorista)"
        value={passengers}
        onChange={onPassengersChange}
        min={0}
        max={MAX_PASSENGERS}
      />
      <Toggle
        label="Incluir motorista na divisão"
        description={participants > 0 ? `Dividir entre ${participants} ${participants === 1 ? 'pessoa' : 'pessoas'}` : 'Ninguém para dividir'}
        checked={includeDriver}
        onChange={onIncludeDriverChange}
      />

      <div className="overflow-hidden rounded-2xl border border-line">
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          className="flex w-full items-center gap-2.5 p-3.5 text-left"
        >
          <Receipt size={20} className="text-accent-text" aria-hidden />
          <span className="flex-1 text-[15px] font-bold text-ink">Despesas adicionais</span>
          <span className="text-[13px] font-semibold text-ink-3">{total > 0 ? formatCurrency(total) : 'Nenhuma'}</span>
          <ChevronDown size={18} className={`text-ink-3 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} aria-hidden />
        </button>
        {open && (
          <div className="flex flex-col gap-3 px-3.5 pb-3.5 animate-fade-in">
            {suggestedTolls != null && suggestedTolls > 0 && expenses.tolls !== suggestedTolls && (
              <div className="flex items-center justify-between gap-2 rounded-xl bg-orange-soft p-2.5 text-xs text-ink">
                <span>Pedágio estimado pelo Google para a rota: <strong>{formatCurrency(suggestedTolls)}</strong></span>
                <Button size="sm" variant="ghost" onClick={() => onExpenseChange('tolls', Math.round(suggestedTolls * 100) / 100)}>
                  Usar
                </Button>
              </div>
            )}
            <div className="grid grid-cols-2 gap-3">
              {EXPENSE_FIELDS.map(({ key, label }) => (
                <DecimalInput
                  key={key}
                  label={label}
                  prefix="R$"
                  placeholder="0,00"
                  min={0}
                  value={expenses[key] || null}
                  onChange={(value) => onExpenseChange(key, value !== null && value >= 0 ? value : 0)}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
