import { clsx } from 'clsx';
import { ArrowUpDown, ChevronUp, Trash } from 'lucide-react';
import type { GeoPoint } from '@qvg/shared';
import { PlaceSearchInput } from '@/modules/maps/components/PlaceSearchInput';
import { useTripDraftStore } from '../store/trip-draft.store';

interface TripSearchCardProps {
  onOriginChange: (point: GeoPoint | null) => void;
  onDestinationChange: (point: GeoPoint | null) => void;
  className?: string;
}

/** Marcadores da coluna esquerda: círculo vazado (origem), ponto (parada) e quadrado laranja (destino). */
function RowMarker({ kind }: { kind: 'origin' | 'stop' | 'destination' }) {
  return (
    <span className="relative z-10 grid w-2.5 shrink-0 place-items-center" aria-hidden>
      {kind === 'origin' && <span className="size-2.5 rounded-full border-[3px] border-accent bg-surface" />}
      {kind === 'stop' && <span className="size-2 rounded-full bg-ink-3 ring-2 ring-surface" />}
      {kind === 'destination' && <span className="size-2.5 rounded-[3px] bg-orange" />}
    </span>
  );
}

/** Cartão de busca sobre o mapa: origem, paradas (opcionais) e destino, com o botão de inverter. */
export function TripSearchCard({ onOriginChange, onDestinationChange, className }: TripSearchCardProps) {
  const origin = useTripDraftStore((s) => s.origin);
  const destination = useTripDraftStore((s) => s.destination);
  const stops = useTripDraftStore((s) => s.stops);
  const { setStop, removeStop, moveStop, swapPoints } = useTripDraftStore.getState();

  const rows = 2 + stops.length;

  return (
    <div className={clsx('flex items-center gap-2.5 rounded-[20px] bg-surface py-1 pr-2 pl-3.5 shadow-[0_6px_24px_var(--color-shadow)]', className)}>
      <div className="relative min-w-0 flex-1">
        {/* Linha pontilhada que liga os marcadores */}
        <span
          aria-hidden
          className="absolute top-6 bottom-6 left-[4px] w-0.5 bg-[length:2px_5px] bg-repeat-y"
          style={{ backgroundImage: 'linear-gradient(var(--color-ink-3) 50%, transparent 50%)' }}
        />
        <div className="flex items-center gap-2.5 border-b border-line">
          <RowMarker kind="origin" />
          <div className="min-w-0 flex-1">
            <PlaceSearchInput variant="compact" label="Origem" placeholder="De onde você sai?" value={origin} onSelect={onOriginChange} />
          </div>
        </div>
        {stops.map((stop, index) => (
          <div key={index} className="flex items-center gap-2.5 border-b border-line animate-fade-in">
            <RowMarker kind="stop" />
            <div className="min-w-0 flex-1">
              <PlaceSearchInput
                variant="compact"
                label={`Parada ${index + 1}`}
                placeholder="Onde você vai passar?"
                value={stop}
                onSelect={(point) => setStop(index, point)}
                trailing={
                  <>
                    {index > 0 && (
                      <button type="button" aria-label={`Mover parada ${index + 1} para cima`} onClick={() => moveStop(index, -1)} className="grid size-8 place-items-center rounded-lg text-ink-3 hover:text-ink">
                        <ChevronUp size={16} />
                      </button>
                    )}
                    <button type="button" aria-label={`Remover parada ${index + 1}`} onClick={() => removeStop(index)} className="grid size-8 place-items-center rounded-lg text-ink-3 hover:text-danger">
                      <Trash size={15} />
                    </button>
                  </>
                }
              />
            </div>
          </div>
        ))}
        <div className="flex items-center gap-2.5">
          <RowMarker kind="destination" />
          <div className="min-w-0 flex-1">
            <PlaceSearchInput variant="compact" label="Destino" placeholder="Para onde você vai?" value={destination} onSelect={onDestinationChange} />
          </div>
        </div>
      </div>
      <button
        type="button"
        onClick={swapPoints}
        disabled={!origin && !destination}
        aria-label="Inverter origem e destino"
        className={clsx('grid size-11 shrink-0 place-items-center rounded-[14px] bg-surface-2 text-ink disabled:opacity-40', rows > 2 && 'self-center')}
      >
        <ArrowUpDown size={20} />
      </button>
    </div>
  );
}
