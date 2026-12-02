import { useState } from 'react';
import { Link } from 'react-router';
import { clsx } from 'clsx';
import { Car, Check, Gauge } from 'lucide-react';
import { DecimalInput } from '@/components/forms/DecimalInput';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { FUEL_LABELS, FUEL_TYPES } from '@/modules/fuel/constants/fuel.constants';
import { FuelPriceInput } from '@/modules/fuel/components/FuelPriceInput';
import { availableProfiles, getCompatibleFuels, resolveConsumption } from '@/modules/vehicles/calculations/consumption';
import { CONSUMPTION_PROFILE_LABELS } from '@/modules/vehicles/constants/vehicle.constants';
import { findVehicle, useVehiclesStore } from '@/modules/vehicles/store/vehicles.store';
import type { ConsumptionProfile } from '@/modules/vehicles/types/vehicle.types';
import { formatKmPerLiter } from '@/utils/format';
import { useTripDraftStore } from '../store/trip-draft.store';

/** Rótulos curtos do segmentado de consumo (cabem em 4 colunas no celular). */
const SHORT_PROFILE_LABELS: Record<ConsumptionProfile, string> = { city: 'Cidade', highway: 'Estrada', average: 'Média', custom: 'Outro' };

/** Passo "Veículo e preço": veículo/combustível (com "Trocar"), consumo usado e preço do litro. */
export function VehicleFuelSection() {
  const vehicles = useVehiclesStore((s) => s.vehicles);
  const { vehicleId, fuelType, consumptionProfile, customKmPerLiter } = useTripDraftStore();
  const { selectVehicle, setFuelType, setConsumptionProfile, setCustomKmPerLiter } = useTripDraftStore();
  const [picking, setPicking] = useState(false);

  const vehicle = findVehicle(vehicles, vehicleId);
  const fuels = vehicle ? getCompatibleFuels(vehicle) : FUEL_TYPES;
  // Sem veículo, o único consumo possível é o personalizado.
  const effectiveProfile: ConsumptionProfile = vehicle ? consumptionProfile : 'custom';
  const resolution = resolveConsumption({ vehicle, fuelType, profile: effectiveProfile, customKmPerLiter });
  const consumption = vehicle && fuelType ? vehicle.consumption[fuelType] : undefined;
  const profiles = availableProfiles(consumption);
  const profileOptions = (['city', 'highway', 'average', 'custom'] as ConsumptionProfile[])
    .filter((p) => p === 'custom' || profiles.includes(p))
    .map((p) => ({ value: p, label: SHORT_PROFILE_LABELS[p] }));

  const vehicleTitle = vehicle?.name ?? 'Sem veículo';
  const vehicleSubtitle = [vehicle ? [vehicle.brand, vehicle.model].filter(Boolean).join(' ') : 'Consumo informado por você', fuelType && FUEL_LABELS[fuelType]]
    .filter(Boolean)
    .join(' · ');

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3">
        <button
          type="button"
          aria-expanded={picking}
          onClick={() => setPicking(!picking)}
          className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-3 text-left"
        >
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent-text">
            <Car size={22} aria-hidden />
          </span>
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="truncate text-[15px] font-bold text-ink">{vehicleTitle}</span>
            <span className="truncate text-[13px] text-ink-2">{vehicleSubtitle}</span>
          </span>
          <span className="text-[13px] font-bold text-accent-text">{picking ? 'Fechar' : 'Trocar'}</span>
        </button>

        {picking && (
          <div className="flex flex-col gap-3 rounded-2xl bg-surface-2 p-3 animate-fade-in">
            <p className="text-[11px] font-extrabold tracking-[0.08em] text-ink-3 uppercase">Veículo</p>
            {vehicles.length === 0 ? (
              <p className="text-[13px] text-ink-2">
                Nenhum veículo cadastrado.{' '}
                <Link to="/veiculos" className="font-bold text-accent-text underline">Cadastrar veículo</Link>
              </p>
            ) : (
              <div role="radiogroup" aria-label="Veículo" className="flex flex-col gap-1.5">
                {[...vehicles.map((v) => ({ id: v.id, name: v.name })), { id: null, name: 'Sem veículo (consumo personalizado)' }].map((option) => {
                  const selected = (option.id ?? null) === (vehicle?.id ?? null);
                  return (
                    <button
                      key={option.id ?? 'none'}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => selectVehicle(findVehicle(vehicles, option.id))}
                      className={clsx(
                        'flex min-h-11 items-center justify-between gap-2 rounded-xl px-3 text-left text-sm font-bold',
                        selected ? 'bg-surface text-accent-text shadow-[0_1px_4px_var(--color-shadow)]' : 'text-ink-2',
                      )}
                    >
                      {option.name}
                      {selected && <Check size={16} aria-hidden />}
                    </button>
                  );
                })}
              </div>
            )}
            <p className="text-[11px] font-extrabold tracking-[0.08em] text-ink-3 uppercase">Combustível</p>
            <div role="radiogroup" aria-label="Combustível" className="flex flex-wrap gap-2">
              {fuels.map((fuel) => (
                <button
                  key={fuel}
                  type="button"
                  role="radio"
                  aria-checked={fuel === fuelType}
                  onClick={() => setFuelType(fuel)}
                  className={clsx(
                    'h-9 rounded-full border px-3 text-[13px] font-bold transition-colors',
                    fuel === fuelType ? 'border-accent bg-accent text-accent-ink' : 'border-line bg-surface text-ink-2',
                  )}
                >
                  {FUEL_LABELS[fuel]}
                </button>
              ))}
            </div>
            {vehicle && <p className="text-xs text-ink-3">Somente combustíveis com consumo cadastrado para este veículo.</p>}
          </div>
        )}

        <span className="text-[13px] font-bold text-ink-2">Consumo usado no cálculo</span>
        <SegmentedControl
          label="Consumo usado no cálculo"
          options={vehicle ? profileOptions : [{ value: 'custom', label: CONSUMPTION_PROFILE_LABELS.custom }]}
          value={vehicle ? consumptionProfile : 'custom'}
          onChange={setConsumptionProfile}
        />

        {effectiveProfile === 'custom' && (
          <DecimalInput label="Consumo personalizado" suffix="km/l" placeholder="Ex.: 11,5" min={0.1} value={customKmPerLiter} onChange={setCustomKmPerLiter} />
        )}

        {resolution.ok ? (
          <p className="flex items-center gap-2 rounded-xl bg-accent-soft px-3 py-2.5 text-[13.5px] text-accent-text">
            <Gauge size={18} aria-hidden />
            <span>
              Usando <strong>{formatKmPerLiter(resolution.kmPerLiter)}</strong> ({CONSUMPTION_PROFILE_LABELS[resolution.profileUsed].toLowerCase()})
              {resolution.isFallback && ` — o consumo "${CONSUMPTION_PROFILE_LABELS[consumptionProfile].toLowerCase()}" não está cadastrado`}
            </span>
          </p>
        ) : (
          vehicle && <p className="text-xs text-orange">{resolution.reason}</p>
        )}
      </div>

      {fuelType && <FuelPriceInput key={fuelType} fuelType={fuelType} />}
    </div>
  );
}
