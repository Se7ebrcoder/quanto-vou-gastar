import { clsx } from 'clsx';
import { Badge } from '@/components/ui/Badge';
import { LEG_LABELS } from '@/modules/trip-calculator/constants/trip.constants';
import type { LegDirection } from '@/modules/trip-calculator/types/trip.types';
import { formatCurrency, formatDuration, formatKm } from '@/utils/format';
import type { LegRoutes } from '../types/route.types';

interface RouteOptionsProps {
  leg: LegRoutes;
  selectedIndex: number;
  onSelect: (direction: LegDirection, index: number) => void;
}

/** Rota principal e alternativas de um trecho, em lista horizontal rolável que sangra até a borda. */
export function RouteOptions({ leg, selectedIndex, onSelect }: RouteOptionsProps) {
  return (
    <div className="flex flex-col gap-2">
      <p className="text-[11px] font-extrabold tracking-[0.08em] text-ink-3 uppercase">
        {LEG_LABELS[leg.direction]} {leg.routes.length > 1 && `· ${leg.routes.length} rotas`}
      </p>
      <div
        role="radiogroup"
        aria-label={`Rotas de ${LEG_LABELS[leg.direction].toLowerCase()}`}
        className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4"
      >
        {leg.routes.map((route, index) => {
          const selected = index === selectedIndex;
          const toll = route.tollEstimates?.[0];
          return (
            <button
              key={route.index}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onSelect(leg.direction, index)}
              className={clsx(
                'flex min-w-[156px] shrink-0 flex-col gap-[3px] rounded-2xl border-[1.5px] px-3.5 py-3 text-left transition-all duration-200',
                selected ? 'border-accent bg-accent-soft' : 'border-line bg-surface',
              )}
            >
              <span className="text-lg font-extrabold tracking-[-0.01em] text-ink">{formatKm(route.distanceMeters / 1000)}</span>
              <span className="text-[13px] font-semibold text-ink-2">{formatDuration(route.durationSeconds)}</span>
              {route.description && <span className="max-w-44 truncate text-xs text-ink-3">via {route.description}</span>}
              {(index === 0 || toll || route.hasTolls) && (
                <span className="mt-1 flex flex-wrap gap-1">
                  {index === 0 && <Badge tone="outline">Recomendada</Badge>}
                  {toll && <Badge tone="warning">Pedágio ≈ {formatCurrency(toll.amount)}</Badge>}
                  {route.hasTolls && !toll && <Badge tone="warning">Com pedágio</Badge>}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
