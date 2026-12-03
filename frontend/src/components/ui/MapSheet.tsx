import { useEffect, useRef, type PointerEvent, type ReactNode } from 'react';
import { clsx } from 'clsx';

/** "open": painel do tamanho do conteúdo (sem rolagem). "peek": só o cabeçalho, para ver o mapa. */
export type SheetSnap = 'open' | 'peek';

/** Arrasto mínimo (px) para abrir/recolher; menos que isso conta como toque. */
const DRAG_THRESHOLD = 30;
const TAP_TOLERANCE = 6;

interface MapSheetProps {
  snap: SheetSnap;
  onSnapChange: (snap: SheetSnap) => void;
  /** No computador o painel é fixo ao lado do mapa (sem alça). */
  docked: boolean;
  header: ReactNode;
  footer?: ReactNode;
  /** Conteúdo flutuante logo acima do painel (ex.: botão "Minha localização"). */
  above?: ReactNode;
  children: ReactNode;
  label: string;
  /** Informa a altura atual do painel no celular (para o mapa enquadrar a rota acima dele). */
  onHeightChange?: (height: number) => void;
}

/**
 * Painel sobre o mapa (bottom sheet). Aberto, ocupa só a altura do conteúdo; recolhido, mostra
 * apenas o cabeçalho. Tocar na alça alterna; arrastar para cima/baixo abre/recolhe.
 * Só rola se a tela for pequena demais para o conteúdo.
 */
export function MapSheet({ snap, onSnapChange, docked, header, footer, above, children, label, onHeightChange }: MapSheetProps) {
  const sheetRef = useRef<HTMLElement>(null);
  const drag = useRef<{ startY: number; moved: boolean } | null>(null);
  const collapsed = !docked && snap === 'peek';

  useEffect(() => {
    const sheet = sheetRef.current;
    if (!sheet || docked || !onHeightChange) return;
    // Só avisa quando a altura estabiliza (fim da animação), para o mapa não reenquadrar a cada quadro.
    let timer: ReturnType<typeof setTimeout> | undefined;
    const observer = new ResizeObserver(() => {
      clearTimeout(timer);
      timer = setTimeout(() => onHeightChange(sheet.offsetHeight), 380);
    });
    observer.observe(sheet);
    return () => {
      clearTimeout(timer);
      observer.disconnect();
    };
  }, [docked, onHeightChange]);

  const toggle = () => onSnapChange(snap === 'open' ? 'peek' : 'open');

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    drag.current = { startY: event.clientY, moved: false };
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    if (drag.current && Math.abs(event.clientY - drag.current.startY) > TAP_TOLERANCE) drag.current.moved = true;
  }
  function onPointerUp(event: PointerEvent<HTMLDivElement>) {
    const state = drag.current;
    drag.current = null;
    if (!state) return;
    if (!state.moved) return toggle();
    const dy = event.clientY - state.startY;
    if (dy > DRAG_THRESHOLD) onSnapChange('peek');
    else if (dy < -DRAG_THRESHOLD) onSnapChange('open');
  }

  return (
    <section
      ref={sheetRef}
      aria-label={label}
      data-snap={docked ? 'docked' : snap}
      className={clsx(
        'z-40 flex flex-col bg-surface',
        docked
          ? 'absolute top-4 right-4 bottom-4 w-[420px] rounded-[26px] shadow-[0_8px_30px_var(--color-shadow)]'
          : 'fixed inset-x-0 bottom-[calc(62px+env(safe-area-inset-bottom))] max-h-[calc(100dvh-62px-env(safe-area-inset-bottom)-env(safe-area-inset-top)-70px)] rounded-t-[26px] shadow-[0_-8px_30px_var(--color-shadow)]',
      )}
    >
      {!docked && above && <div className="absolute right-3.5 bottom-full mb-3">{above}</div>}

      {!docked && (
        <div
          role="button"
          tabIndex={0}
          aria-label={collapsed ? 'Abrir o painel' : 'Recolher o painel para ver o mapa'}
          aria-expanded={!collapsed}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={() => (drag.current = null)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault();
              toggle();
            }
          }}
          className="flex shrink-0 cursor-grab touch-none justify-center pt-2.5 pb-2 active:cursor-grabbing"
        >
          <span className="h-[5px] w-10 rounded-[3px] bg-line" aria-hidden />
        </div>
      )}

      <div className={clsx('shrink-0 px-4', docked && 'pt-5', collapsed && 'pb-3')}>{header}</div>

      {/* Conteúdo + rodapé: recolhem juntos com animação de altura (0fr ↔ 1fr). */}
      <div
        inert={collapsed}
        className={clsx(
          'grid min-h-0 transition-[grid-template-rows] duration-[350ms] ease-[cubic-bezier(.2,.8,.2,1)]',
          docked ? 'flex-1' : 'shrink',
          collapsed ? 'grid-rows-[0fr]' : 'grid-rows-[minmax(0,1fr)]',
        )}
      >
        <div className="flex min-h-0 flex-col overflow-hidden">
          <div className={clsx('no-scrollbar min-h-0 shrink overflow-x-hidden overflow-y-auto overscroll-contain px-4 pb-3', docked ? 'flex-1 pt-5' : 'pt-3')}>
            {children}
          </div>
          {footer && <div className="shrink-0 border-t border-line px-4 pt-2.5 pb-3">{footer}</div>}
        </div>
      </div>
    </section>
  );
}
