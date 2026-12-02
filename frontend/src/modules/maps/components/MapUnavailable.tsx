import { MapPinOff } from 'lucide-react';

export function MapUnavailable({ reason, fullBleed = false }: { reason: string; fullBleed?: boolean }) {
  return (
    <div className={fullBleed ? 'grid h-full place-items-center bg-surface-2 p-6 pb-[45dvh] text-center' : 'grid h-full min-h-64 place-items-center rounded-[20px] bg-surface-2 p-6 text-center'}>
      <div className="max-w-xs">
        <MapPinOff className="mx-auto mb-2 text-ink-3" size={32} aria-hidden />
        <p className="text-sm font-bold text-ink-2">Mapa indisponível</p>
        <p className="mt-1 text-xs text-ink-3">{reason}</p>
      </div>
    </div>
  );
}
