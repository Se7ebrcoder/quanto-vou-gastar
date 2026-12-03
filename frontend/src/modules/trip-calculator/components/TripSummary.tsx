import { formatCurrency, formatDuration, formatKm, formatLiters } from '@/utils/format';
import { TRIP_MODE_LABELS } from '../constants/trip.constants';
import type { TripEstimate } from '../types/trip-estimate.types';

/** Resultado: só o custo total em destaque e um resumo da viagem (sem detalhar ida/volta). */
export function TripSummary({ estimate }: { estimate: TripEstimate }) {
  const { cost } = estimate;

  return (
    <section aria-labelledby="trip-summary-title" className="flex flex-col gap-2 animate-fade-in">
      <div className="flex flex-col gap-0.5 rounded-[20px] bg-hero px-4 py-3.5 text-on-hero">
        <h2 id="trip-summary-title" className="text-[13px] font-semibold opacity-85">
          Sua viagem vai custar aproximadamente
        </h2>
        <p className="text-[34px] leading-[1.15] font-extrabold tracking-[-0.03em]" data-testid="trip-total">
          {formatCurrency(cost.fuelCost)}
        </p>
        <p className="text-[13px] opacity-85">
          {TRIP_MODE_LABELS[estimate.mode]} · {formatKm(cost.totalDistanceKm)} · {formatLiters(cost.totalLiters)} · {formatDuration(cost.totalDurationSeconds)}
        </p>
      </div>
      <p className="text-[11.5px] leading-snug text-ink-3">Valor estimado: o consumo real pode variar.</p>
    </section>
  );
}
