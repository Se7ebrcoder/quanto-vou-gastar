import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { clsx } from 'clsx';

export type SheetSnap = 'peek' | 'half' | 'full';

/** Alturas do painel no celular. "full" deixa ~70px do mapa visíveis acima dele. */
const SNAP_CSS: Record<SheetSnap, string> = {
  peek: '170px',
  half: 'min(360px, 52dvh)',
  full: 'calc(100dvh - 62px - env(safe-area-inset-bottom) - env(safe-area-inset-top) - 70px)',
};
const NEXT_SNAP: Record<SheetSnap, SheetSnap> = { peek: 'half', half: 'full', full: 'peek' };
const TAP_TOLERANCE = 6;

function snapHeights(): Record<SheetSnap, number> {
  const viewport = window.innerHeight;
  return { peek: 170, half: Math.min(360, viewport * 0.52), full: viewport - 62 - 70 };
}

interface MapSheetProps {
  snap: SheetSnap;
  onSnapChange: (snap: SheetSnap) => void;
  /** No computador o painel é fixo ao lado do mapa (sem alça). */
  docked: boolean;
  header: ReactNode;
  footer?: ReactNode;
  /** Conteúdo flutuante logo acima do painel (ex.: botão "Minha localização"); some em tela cheia. */
  above?: ReactNode;
  children: ReactNode;
  label: string;
  /** Quando muda (ex.: troca de passo), a rolagem do conteúdo volta ao topo. */
  contentKey?: string | number;
}

/**
 * Painel deslizante sobre o mapa (bottom sheet) com três alturas: peek, meio e cheio.
 * Tocar na alça alterna as alturas; arrastar encaixa na altura mais próxima.
 */
export function MapSheet({ snap, onSnapChange, docked, header, footer, above, children, label, contentKey }: MapSheetProps) {
  const sheetRef = useRef<HTMLElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 });
  }, [contentKey]);
  const drag = useRef<{ startY: number; startHeight: number; moved: boolean } | null>(null);
  const [dragHeight, setDragHeight] = useState<number | null>(null);

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    drag.current = { startY: event.clientY, startHeight: sheetRef.current?.offsetHeight ?? 0, moved: false };
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    const state = drag.current;
    if (!state) return;
    const dy = event.clientY - state.startY;
    if (Math.abs(dy) > TAP_TOLERANCE) state.moved = true;
    if (!state.moved) return;
    const { peek, full } = snapHeights();
    setDragHeight(Math.min(full, Math.max(peek - 40, state.startHeight - dy)));
  }
  function onPointerUp() {
    const state = drag.current;
    drag.current = null;
    if (!state) return;
    if (!state.moved || dragHeight === null) {
      onSnapChange(NEXT_SNAP[snap]);
    } else {
      const heights = snapHeights();
      const nearest = (Object.keys(heights) as SheetSnap[]).reduce((best, key) =>
        Math.abs(heights[key] - dragHeight) < Math.abs(heights[best] - dragHeight) ? key : best,
      );
      onSnapChange(nearest);
    }
    setDragHeight(null);
  }

  return (
    <section
      ref={sheetRef}
      aria-label={label}
      data-snap={docked ? 'docked' : snap}
      style={docked ? undefined : { height: dragHeight !== null ? `${dragHeight}px` : SNAP_CSS[snap] }}
      className={clsx(
        'z-40 flex flex-col bg-surface',
        docked
          ? 'absolute top-4 right-4 bottom-4 w-[420px] rounded-[26px] shadow-[0_8px_30px_var(--color-shadow)]'
          : 'fixed inset-x-0 bottom-[calc(62px+env(safe-area-inset-bottom))] rounded-t-[26px] shadow-[0_-8px_30px_var(--color-shadow)]',
        !docked && dragHeight === null && 'transition-[height] duration-[350ms] ease-[cubic-bezier(.2,.8,.2,1)]',
      )}
    >
      {!docked && above && snap !== 'full' && <div className="absolute right-3.5 bottom-full mb-3">{above}</div>}

      {!docked && (
        <div
          role="button"
          tabIndex={0}
          aria-label="Expandir ou recolher o painel"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault();
              onSnapChange(NEXT_SNAP[snap]);
            }
          }}
          className="flex shrink-0 cursor-grab touch-none justify-center pt-2.5 pb-2 active:cursor-grabbing"
        >
          <span className="h-[5px] w-10 rounded-[3px] bg-line" aria-hidden />
        </div>
      )}

      <div className={clsx('shrink-0 px-4', docked && 'pt-5')}>{header}</div>

      <div ref={scrollRef} className="no-scrollbar min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain px-4 pt-5 pb-[18px]">{children}</div>

      {footer && <div className="shrink-0 border-t border-line px-4 pt-2.5 pb-3">{footer}</div>}
    </section>
  );
}
