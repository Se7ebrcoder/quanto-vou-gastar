import { useMemo, useState } from 'react';
import { clsx } from 'clsx';
import { Check } from 'lucide-react';
import { Alert } from '@/components/feedback/Alert';
import { DecimalInput } from '@/components/forms/DecimalInput';
import { Select } from '@/components/forms/Select';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { FUEL_COLORS, FUEL_LABELS, FUEL_TYPES } from '@/modules/fuel/constants/fuel.constants';
import { useFuelPricesStore } from '@/modules/fuel/store/fuel-prices.store';
import type { FuelType } from '@/modules/fuel/types/fuel.types';
import { CalculationError } from '@/modules/trip-calculator/calculations/calculation-error';
import { LEGS_BY_MODE, TRIP_MODE_LABELS } from '@/modules/trip-calculator/constants/trip.constants';
import { selectedLegRoute, useTripDraftStore } from '@/modules/trip-calculator/store/trip-draft.store';
import { resolveConsumption } from '@/modules/vehicles/calculations/consumption';
import { findVehicle, useVehiclesStore } from '@/modules/vehicles/store/vehicles.store';
import type { Vehicle } from '@/modules/vehicles/types/vehicle.types';
import { formatCurrency, formatKm, formatKmPerLiter, formatLiters, formatPercent } from '@/utils/format';
import { breakEvenRatio, compareFuels, priceRatio } from '../calculations/fuel-comparison';
import type { FuelOptionInput } from '../types/fuel-comparison.types';

interface Row {
  enabled: boolean;
  kmPerLiter: number | null;
  price: number | null;
}

type DistanceSource = 'trip' | 'manual';
const NO_VEHICLE = '__none__';

/** "Qual Combustível Compensa Mais?" — compara o custo da mesma viagem com combustíveis diferentes. */
export function FuelComparisonPanel() {
  const draft = useTripDraftStore();
  const vehicles = useVehiclesStore((s) => s.vehicles);
  const defaultVehicleId = useVehiclesStore((s) => s.defaultVehicleId);
  const prices = useFuelPricesStore((s) => s.prices);

  const tripDistanceKm = useMemo(() => {
    const legs = LEGS_BY_MODE[draft.mode].map((d) => selectedLegRoute(draft, d));
    if (legs.some((l) => !l)) return null;
    return legs.reduce((sum, leg) => sum + (leg?.distanceMeters ?? 0), 0) / 1000;
  }, [draft]);

  const [source, setSource] = useState<DistanceSource>(tripDistanceKm ? 'trip' : 'manual');
  const [manualKm, setManualKm] = useState<number | null>(100);
  const [vehicleId, setVehicleId] = useState<string | null>(draft.vehicleId ?? defaultVehicleId);
  const vehicle = findVehicle(vehicles, vehicleId);

  const [rows, setRows] = useState<Record<FuelType, Row>>(() => buildRows(vehicle));

  function buildRows(vehicle: Vehicle | null): Record<FuelType, Row> {
    return Object.fromEntries(
      FUEL_TYPES.map((fuel) => {
        const resolution = resolveConsumption({ vehicle, fuelType: fuel, profile: draft.consumptionProfile === 'custom' ? 'average' : draft.consumptionProfile, customKmPerLiter: null });
        const kmPerLiter = resolution.ok ? resolution.kmPerLiter : null;
        const enabled = vehicle ? kmPerLiter !== null : fuel === 'gasolina_comum' || fuel === 'etanol';
        return [fuel, { enabled, kmPerLiter, price: prices[fuel]?.price ?? null }];
      }),
    ) as Record<FuelType, Row>;
  }


  const distanceKm = source === 'trip' ? tripDistanceKm : manualKm;
  const update = (fuel: FuelType, patch: Partial<Row>) => setRows((r) => ({ ...r, [fuel]: { ...r[fuel], ...patch } }));

  const comparison = useMemo(() => {
    const inputs: FuelOptionInput[] = FUEL_TYPES.filter((f) => rows[f].enabled)
      .filter((f) => rows[f].kmPerLiter && rows[f].price)
      .map((f) => ({ fuelType: f, kmPerLiter: rows[f].kmPerLiter!, pricePerLiter: rows[f].price! }));
    if (!distanceKm) return { error: 'Informe a distância da viagem.' };
    try {
      return { result: compareFuels(distanceKm, inputs) };
    } catch (error) {
      if (error instanceof CalculationError) return { error: error.message };
      throw error;
    }
  }, [rows, distanceKm]);

  const g = rows.gasolina_comum;
  const e = rows.etanol;
  const showEthanolInfo = g.enabled && e.enabled && g.price && e.price && g.kmPerLiter && e.kmPerLiter;

  const tripVehicle = findVehicle(vehicles, draft.vehicleId);
  const result = 'result' in comparison ? comparison.result : null;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3">
        <SegmentedControl<DistanceSource>
          label="Distância usada"
          value={source}
          onChange={setSource}
          options={[
            { value: 'trip', label: 'Viagem atual' },
            { value: 'manual', label: 'Informar distância' },
          ]}
        />
        {source === 'trip' ? (
          tripDistanceKm ? (
            <div className="flex flex-col gap-0.5 rounded-[20px] border border-line bg-surface px-3.5 py-3">
              <span className="text-xs text-ink-3">Viagem atual · {TRIP_MODE_LABELS[draft.mode]}</span>
              <span className="text-[15px] font-bold text-ink">
                {formatKm(tripDistanceKm)}
                {tripVehicle && ` · ${tripVehicle.name}`}
              </span>
              <span className="truncate text-xs text-ink-2">
                {draft.origin?.label} → {draft.destination?.label}
              </span>
            </div>
          ) : (
            <Alert tone="info">Nenhuma rota calculada ainda. Calcule uma viagem na tela Início ou informe a distância.</Alert>
          )
        ) : (
          <DecimalInput label="Distância da viagem" suffix="km" min={0.1} value={manualKm} onChange={setManualKm} hint="Use a distância real do percurso (ex.: hodômetro ou rota)." />
        )}
        {vehicles.length > 0 && (
          <Select
            label="Veículo (preenche os consumos)"
            value={vehicleId ?? NO_VEHICLE}
            onChange={(event) => {
              const id = event.target.value === NO_VEHICLE ? null : event.target.value;
              setVehicleId(id);
              setRows(buildRows(findVehicle(vehicles, id)));
            }}
            options={[...vehicles.map((v) => ({ value: v.id, label: v.name })), { value: NO_VEHICLE, label: 'Nenhum (informar manualmente)' }]}
          />
        )}
      </div>

      {'error' in comparison && comparison.error && (
        <Alert tone="info">{comparison.error}</Alert>
      )}

      {result && (
        <section aria-label="Resultado da comparação" className="flex flex-col gap-2 animate-slide-up">
          <p className="text-[15px] font-extrabold text-ink">{FUEL_LABELS[result.cheapest.fuelType]} compensa mais</p>
          <p className="text-[13px] text-ink-2">
            {result.maxSavings > 0.004 ? (
              <>
                Economia de <strong>{formatCurrency(result.maxSavings)}</strong> ({formatPercent(result.maxSavingsPercent)}) em relação a {FUEL_LABELS[result.mostExpensive.fuelType].toLowerCase()} · {formatKm(result.options[0]!.distanceKm)}.
              </>
            ) : (
              'As opções têm o mesmo custo para esta viagem.'
            )}
          </p>
          <ul className="flex flex-col gap-2">
            {result.options.map((option) => (
              <li
                key={option.fuelType}
                className={clsx(
                  'flex items-center gap-3 rounded-[20px] border-[1.5px] px-3.5 py-3',
                  option.isCheapest ? 'border-accent bg-accent-soft' : 'border-line bg-surface',
                )}
              >
                <span className={clsx('w-1.5 self-stretch rounded-full', FUEL_COLORS[option.fuelType])} aria-hidden />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="text-[15px] font-bold text-ink">{FUEL_LABELS[option.fuelType]}</span>
                  <span className="text-xs text-ink-2">
                    {formatKmPerLiter(option.kmPerLiter)} · {formatCurrency(option.pricePerLiter)}/L · {formatLiters(option.liters)}
                  </span>
                </span>
                <span className="flex flex-col items-end">
                  <span className="text-[17px] font-extrabold text-ink">{formatCurrency(option.cost)}</span>
                  <span className={clsx('text-xs font-bold', option.isCheapest ? 'text-accent-text' : 'text-ink-3')}>
                    {option.isCheapest ? 'Compensa mais' : `+ ${formatCurrency(option.differenceFromCheapest)}`}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="flex flex-col gap-2" aria-label="Combustíveis na comparação">
        <h3 className="text-[11px] font-extrabold tracking-[0.08em] text-ink-3 uppercase">Combustíveis na comparação</h3>
        {FUEL_TYPES.map((fuel) => {
          const row = rows[fuel];
          // Com um veículo escolhido, combustível sem consumo cadastrado não entra na comparação.
          const unavailable = Boolean(vehicle) && row.kmPerLiter === null;
          return (
            <div key={fuel} className={clsx('rounded-[20px] border border-line bg-surface p-3.5', unavailable && 'opacity-55')}>
              <label className={clsx('flex min-h-8 items-center gap-2.5 text-[15px] font-bold text-ink', unavailable ? 'cursor-not-allowed' : 'cursor-pointer')}>
                <input
                  type="checkbox"
                  className="peer sr-only"
                  checked={row.enabled && !unavailable}
                  disabled={unavailable}
                  onChange={(ev) => update(fuel, { enabled: ev.target.checked })}
                />
                <span
                  aria-hidden
                  className={clsx(
                    'grid size-6 shrink-0 place-items-center rounded-[7px] border-[1.5px] transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-accent',
                    row.enabled && !unavailable ? 'border-accent bg-accent text-accent-ink' : 'border-line',
                  )}
                >
                  {row.enabled && !unavailable && <Check size={15} strokeWidth={3} />}
                </span>
                <span className={clsx('size-2.5 rounded-full', FUEL_COLORS[fuel])} aria-hidden />
                {FUEL_LABELS[fuel]}
                {unavailable && <span className="ml-auto text-xs font-semibold text-ink-3">Sem consumo cadastrado</span>}
              </label>
              {row.enabled && !unavailable && (
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <DecimalInput label="Consumo" suffix="km/l" min={0.1} value={row.kmPerLiter} onChange={(v) => update(fuel, { kmPerLiter: v })} />
                  <DecimalInput label="Preço" prefix="R$" suffix="/L" min={0.01} value={row.price} onChange={(v) => update(fuel, { price: v })} />
                </div>
              )}
            </div>
          );
        })}
      </section>

      {result && showEthanolInfo && (
        <p className="rounded-xl bg-surface-2 p-3 text-xs text-ink-2">
          Referência: o etanol custa {formatPercent(priceRatio(e.price!, g.price!))} do preço da gasolina. Com os consumos informados, ele
          compensa enquanto custar até {formatPercent(breakEvenRatio(e.kmPerLiter!, g.kmPerLiter!))} da gasolina. A regra genérica dos 70% não é usada no
          resultado — o cálculo acima considera o rendimento real do seu veículo.
        </p>
      )}
      <p className="text-xs text-ink-3">Valores estimados com base no consumo e nos preços informados.</p>
    </div>
  );
}
