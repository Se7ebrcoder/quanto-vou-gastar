import { Fragment } from 'react';
import { ESTIMATE_DISCLAIMER } from '@/constants/app.constants';
import { formatCurrency, formatDuration, formatKm, formatLiters } from '@/utils/format';
import { LEG_LABELS, TRIP_MODE_LABELS } from '../constants/trip.constants';
import type { TripEstimate } from '../types/trip-estimate.types';

/** Resultado: custo total em destaque, resumo da viagem e custo de cada trecho. */
export function TripSummary({ estimate }: { estimate: TripEstimate }) {
  const { cost } = estimate;
  // Só vale detalhar quando há mais de um trecho (ida e volta, ou paradas no caminho).
  const detailed = cost.legs.length > 1 || cost.legs.some((leg) => (leg.segments?.length ?? 0) > 1);

  return (
    <section aria-labelledby="trip-summary-title" className="flex flex-col gap-3 animate-fade-in">
      <div className="flex flex-col gap-1 rounded-[22px] bg-hero p-5 text-on-hero">
        <h2 id="trip-summary-title" className="text-[13.5px] font-semibold opacity-85">
          Sua viagem vai custar aproximadamente
        </h2>
        <p className="text-[40px] leading-[1.15] font-extrabold tracking-[-0.03em]" data-testid="trip-total">
          {formatCurrency(cost.fuelCost)}
        </p>
        <p className="text-[13.5px] opacity-85">
          {TRIP_MODE_LABELS[estimate.mode]} · {formatKm(cost.totalDistanceKm)} · {formatLiters(cost.totalLiters)} · {formatDuration(cost.totalDurationSeconds)}
        </p>
      </div>

      {detailed && (
        <dl className="rounded-2xl border border-line bg-surface px-3.5 py-1">
          {cost.legs.map((leg) => (
            <Fragment key={leg.direction}>
              <div className="flex items-center justify-between gap-3 border-b border-line py-2.5 last:border-0">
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
        </dl>
      )}

      <p className="text-xs text-ink-3">{ESTIMATE_DISCLAIMER}</p>
    </section>
  );
}
