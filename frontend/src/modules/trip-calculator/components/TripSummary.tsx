import { Fragment, type ReactNode } from 'react';
import { StatCard } from '@/components/cards/StatCard';
import { ESTIMATE_DISCLAIMER } from '@/constants/app.constants';
import { FUEL_LABELS } from '@/modules/fuel/constants/fuel.constants';
import { CONSUMPTION_PROFILE_LABELS } from '@/modules/vehicles/constants/vehicle.constants';
import { formatCurrency, formatDuration, formatKm, formatKmPerLiter, formatLiters } from '@/utils/format';
import { LEG_LABELS, TRIP_MODE_LABELS } from '../constants/trip.constants';
import type { TripEstimate } from '../types/trip-estimate.types';

interface TripSummaryProps {
  estimate: TripEstimate;
  vehicleName?: string | null;
  actions?: ReactNode;
}

const people = (n: number) => (n === 1 ? '1 pessoa' : `${n} pessoas`);

/** Passo "Resultado": custo total em destaque, estatísticas 2×3 e custo por trecho. */
export function TripSummary({ estimate, vehicleName, actions }: TripSummaryProps) {
  const { cost, split, consumption } = estimate;
  const hasExpenses = split.expensesTotal > 0;
  const stopCount = Math.max(0, ...cost.legs.map((leg) => (leg.segments?.length ?? 1) - 1));
  const participants = Math.max(1, split.participants);

  return (
    <section aria-labelledby="trip-summary-title" className="flex flex-col gap-3 animate-slide-up">
      <div className="flex flex-col gap-1 rounded-[22px] bg-hero p-5 text-on-hero">
        <h2 id="trip-summary-title" className="text-[13.5px] font-semibold opacity-85">
          Sua viagem vai custar aproximadamente
        </h2>
        <p className="text-[44px] leading-[1.1] font-extrabold tracking-[-0.03em]" data-testid="trip-total">
          {formatCurrency(split.total)}
        </p>
        <p className="text-[13.5px] opacity-85">
          {TRIP_MODE_LABELS[estimate.mode]} · {formatKm(cost.totalDistanceKm)} · {formatLiters(cost.totalLiters)}
        </p>
        <div className="mt-3 flex items-center justify-between gap-3 border-t border-[rgba(255,255,255,.18)] pt-3">
          <span className="text-[13.5px] whitespace-nowrap opacity-85">Por pessoa · {people(participants)}</span>
          <span className="text-[17px] font-extrabold">
            {split.perPerson !== null ? formatCurrency(split.perPerson) : '—'}
            {split.perPerson !== null && participants > 1 && <span className="sr-only"> por pessoa</span>}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        <StatCard label="Distância total" value={formatKm(cost.totalDistanceKm)} hint={TRIP_MODE_LABELS[estimate.mode]} />
        <StatCard label="Combustível" value={formatLiters(cost.totalLiters)} hint={formatCurrency(cost.fuelCost)} />
        <StatCard
          label="Tempo estimado"
          value={formatDuration(cost.totalDurationSeconds)}
          hint={stopCount === 0 ? 'Sem paradas' : stopCount === 1 ? '1 parada' : `${stopCount} paradas`}
        />
        <StatCard label="Valor por pessoa" value={split.perPerson !== null ? formatCurrency(split.perPerson) : '—'} hint={people(participants)} />
        <StatCard
          label="Consumo médio"
          value={formatKmPerLiter(consumption.kmPerLiter)}
          hint={`${CONSUMPTION_PROFILE_LABELS[consumption.profileUsed]}${vehicleName ? ` · ${vehicleName}` : ''}`}
        />
        <StatCard label="Preço por litro" value={formatCurrency(estimate.pricePerLiter)} hint={estimate.fuelType ? FUEL_LABELS[estimate.fuelType] : undefined} />
      </div>

      <div className="rounded-2xl border border-line bg-surface px-3.5 py-3">
        <h3 className="text-[15px] font-extrabold text-ink">Custo por trecho</h3>
        <dl className="mt-1">
          {cost.legs.map((leg) => (
            <Fragment key={leg.direction}>
              <div className="flex items-center justify-between gap-3 border-b border-line py-2.5">
                <dt className="flex flex-col">
                  <span className="text-[15px] font-bold text-ink">{LEG_LABELS[leg.direction]}</span>
                  <span className="text-xs text-ink-3">
                    {formatKm(leg.distanceKm)} · {formatLiters(leg.liters)}
                  </span>
                </dt>
                <dd className="text-[15px] font-extrabold whitespace-nowrap text-ink">{formatCurrency(leg.cost)}</dd>
              </div>
              {/* Com paradas, detalha cada trecho do sentido. */}
              {(leg.segments?.length ?? 0) > 1 &&
                leg.segments!.map((segment, index) => (
                  <div key={index} className="flex items-center justify-between gap-3 border-b border-line py-2 pl-3">
                    <dt className="flex min-w-0 flex-col">
                      <span className="line-clamp-2 text-[13px] font-semibold text-ink-2">
                        {segment.from} → {segment.to}
                      </span>
                      <span className="text-[11.5px] text-ink-3">
                        {formatKm(segment.distanceKm)} · {formatLiters(segment.liters)}
                      </span>
                    </dt>
                    <dd className="text-[13px] font-bold whitespace-nowrap text-ink-2">{formatCurrency(segment.cost)}</dd>
                  </div>
                ))}
            </Fragment>
          ))}
          {hasExpenses && (
            <div className="flex items-center justify-between gap-3 border-b border-line py-2.5">
              <dt className="flex flex-col">
                <span className="text-[15px] font-bold text-ink">Despesas adicionais</span>
                <span className="text-xs text-ink-3">Pedágios e outros</span>
              </dt>
              <dd className="text-[15px] font-extrabold whitespace-nowrap text-ink">{formatCurrency(split.expensesTotal)}</dd>
            </div>
          )}
          <div className="flex items-center justify-between gap-3 pt-2.5">
            <dt className="text-[15px] font-extrabold text-ink">Total</dt>
            <dd className="text-[17px] font-extrabold whitespace-nowrap text-accent-text">{formatCurrency(split.total)}</dd>
          </div>
        </dl>
      </div>

      <p className="text-xs text-ink-3">{ESTIMATE_DISCLAIMER}</p>
      {actions}
    </section>
  );
}
