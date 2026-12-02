import { FUEL_LABELS } from '@/modules/fuel/constants/fuel.constants';
import { TRIP_MODE_LABELS } from '@/modules/trip-calculator/constants/trip.constants';
import { formatCurrency, formatDate, formatDuration, formatKm, formatKmPerLiter, formatLiters } from '@/utils/format';
import type { TripRecord } from '../types/trip-history.types';

const ROWS: Array<{ label: string; value: (t: TripRecord) => string }> = [
  { label: 'Data', value: (t) => formatDate(t.createdAt) },
  { label: 'Modalidade', value: (t) => TRIP_MODE_LABELS[t.mode] },
  { label: 'Distância', value: (t) => formatKm(t.totals.distanceKm) },
  { label: 'Tempo', value: (t) => formatDuration(t.totals.durationSeconds) },
  { label: 'Veículo', value: (t) => t.vehicle?.name ?? 'Personalizado' },
  { label: 'Combustível', value: (t) => (t.fuelType ? FUEL_LABELS[t.fuelType] : '—') },
  { label: 'Consumo', value: (t) => formatKmPerLiter(t.kmPerLiter) },
  { label: 'Preço/L', value: (t) => formatCurrency(t.pricePerLiter) },
  { label: 'Litros', value: (t) => formatLiters(t.totals.liters) },
  { label: 'Combustível (R$)', value: (t) => formatCurrency(t.totals.fuelCost) },
  { label: 'Despesas', value: (t) => formatCurrency(t.totals.expensesTotal) },
  { label: 'Total', value: (t) => formatCurrency(t.totals.total) },
  { label: 'Por pessoa', value: (t) => (t.totals.perPerson !== null ? formatCurrency(t.totals.perPerson) : '—') },
];

/** Comparação lado a lado de viagens salvas. */
export function TripComparisonTable({ trips }: { trips: TripRecord[] }) {
  const cheapest = Math.min(...trips.map((t) => t.totals.total));
  return (
    <div className="overflow-x-auto rounded-2xl bg-white ring-1 ring-slate-200/70">
      <table className="w-full min-w-[32rem] text-sm">
        <thead>
          <tr className="border-b border-slate-200 text-left">
            <th className="px-3 py-2 text-xs font-medium text-slate-500">Item</th>
            {trips.map((t) => (
              <th key={t.id} className="px-3 py-2 text-xs font-semibold text-slate-800">
                <span className="line-clamp-2">{t.origin.label} → {t.destination.label}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="tabular-nums">
          {ROWS.map((row) => (
            <tr key={row.label} className="border-b border-slate-100 last:border-0">
              <th scope="row" className="px-3 py-1.5 text-left text-xs font-medium text-slate-500">{row.label}</th>
              {trips.map((t) => (
                <td key={t.id} className={`px-3 py-1.5 ${row.label === 'Total' && t.totals.total === cheapest ? 'font-bold text-emerald-700' : ''}`}>
                  {row.value(t)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
