import { Link } from 'react-router';
import { TRIP_MODE_LABELS } from '@/modules/trip-calculator/constants/trip.constants';
import { formatCurrency, formatDateTime, formatKm } from '@/utils/format';
import type { TripRecord } from '../types/trip-history.types';

interface TripHistoryCardProps {
  trip: TripRecord;
  selectable: boolean;
  selected: boolean;
  onToggleSelect: () => void;
}

/** Viagem salva: trilha A → B, data e tipo, custo e distância. */
export function TripHistoryCard({ trip, selectable, selected, onToggleSelect }: TripHistoryCardProps) {
  const stops = trip.stops?.length ?? 0;
  return (
    <article className="flex items-stretch rounded-[20px] border border-line bg-surface animate-slide-up">
      {selectable && (
        <label className="flex cursor-pointer items-center pl-4">
          <input type="checkbox" className="size-5 accent-accent" checked={selected} onChange={onToggleSelect} aria-label="Selecionar para comparar" />
        </label>
      )}
      <Link to={`/viagens/${trip.id}`} className="flex min-w-0 flex-1 items-center gap-3 p-4">
        <span className="flex flex-col items-center gap-[3px] self-stretch py-1.5" aria-hidden>
          <span className="size-2.5 rounded-full border-[3px] border-accent" />
          <span className="w-0.5 flex-1 bg-line" />
          <span className="size-2.5 rounded-[3px] bg-orange" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[14.5px] font-bold text-ink">{trip.origin.label}</p>
          <p className="truncate text-[14.5px] font-bold text-ink">{trip.destination.label}</p>
          <p className="mt-1 text-xs text-ink-3">
            {formatDateTime(trip.createdAt)} · {TRIP_MODE_LABELS[trip.mode]}
            {stops > 0 && ` · via ${stops} ${stops === 1 ? 'parada' : 'paradas'}`}
          </p>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-base font-extrabold text-ink">{formatCurrency(trip.totals.total)}</p>
          <p className="text-xs text-ink-3">{formatKm(trip.totals.distanceKm)}</p>
          {trip.totals.perPerson !== null && trip.participants > 1 && <p className="text-xs text-ink-3">{formatCurrency(trip.totals.perPerson)}/pessoa</p>}
        </div>
      </Link>
    </article>
  );
}
