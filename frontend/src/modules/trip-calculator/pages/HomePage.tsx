import { useMemo, useState } from 'react';
import { Check, LocateFixed, Plus, X } from 'lucide-react';
import type { LatLng } from '@qvg/shared';
import { Alert } from '@/components/feedback/Alert';
import { Spinner } from '@/components/feedback/Spinner';
import { DecimalInput } from '@/components/forms/DecimalInput';
import { Toggle } from '@/components/forms/Toggle';
import { Button } from '@/components/ui/Button';
import { MapSheet, type SheetSnap } from '@/components/ui/MapSheet';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { isGoogleMapsConfigured } from '@/constants/env';
import { useGeolocation } from '@/hooks/useGeolocation';
import { useIsMobile } from '@/hooks/useMediaQuery';
import { TripMap, type MapRouteLine } from '@/modules/maps/components/TripMap';
import { pointFromCoordinates } from '@/modules/maps/services/geocoding.service';
import type { PointTarget } from '@/modules/maps/types/maps.types';
import { useTripRoutes } from '@/modules/routes/hooks/useTripRoutes';
import { MAX_STOPS } from '@/modules/routes/utils/waypoints';
import { createTripRecord } from '@/modules/trip-history/services/trip-history.service';
import { useTripHistoryStore } from '@/modules/trip-history/store/trip-history.store';
import { formatCurrency } from '@/utils/format';
import { hapticTap } from '@/utils/haptics';
import { TripSearchCard } from '../components/TripSearchCard';
import { TripSummary } from '../components/TripSummary';
import { LEGS_BY_MODE } from '../constants/trip.constants';
import { useTripCalculator } from '../hooks/useTripCalculator';
import { useTripDraftStore } from '../store/trip-draft.store';
import type { TripEstimate } from '../types/trip-estimate.types';
import type { TripMode } from '../types/trip.types';
import { validateKmPerLiter, validatePrice } from '../validators/trip.validator';

const SHORT_MODE_LABELS: Record<TripMode, string> = { outbound: 'Só ida', return: 'Só volta', round: 'Ida e volta' };
const LEG_COLORS = { outbound: 'accent', return: 'orange' } as const;
const TOAST_MS = 2200;

/**
 * Margens do enquadramento no celular: a rota fica na faixa de mapa entre o cartão de busca
 * (em cima) e o painel (embaixo), que tem a altura do conteúdo. Margens maiores que a tela
 * fariam o Google desistir e mostrar o mundo inteiro, por isso sempre sobra uma faixa mínima.
 */
function mobileFitPadding(sheetHeight: number, stopCount: number): google.maps.Padding {
  const height = typeof window === 'undefined' ? 800 : window.innerHeight;
  // Cartão de busca + altura do pino (ele "sobe" a partir do ponto). Os atalhos podem ficar sobre a rota.
  const card = 118 + stopCount * 48 + 46;
  const bottom = Math.min(Math.round(sheetHeight + 62 + 16), height - card - 120); // painel + barra de abas + folga
  const top = Math.max(card, Math.min(card + 90, height - bottom - 160));
  return { top, bottom, left: 40, right: 40 };
}

/** Assinatura da estimativa para saber se ela já foi salva no histórico. */
const estimateSignature = (estimate: TripEstimate) =>
  JSON.stringify([
    estimate.mode,
    estimate.cost.legs.map((l) => l.segments?.map((s) => s.from + s.to)),
    estimate.legs.map((l) => l.route.encodedPolyline.length + ':' + l.route.distanceMeters),
    estimate.kmPerLiter,
    estimate.pricePerLiter,
  ]);

/** Erro de um campo só depois que algo foi digitado (campo vazio não é erro, é pendência). */
const fieldError = (value: number | null, validate: (v: number | null) => string | null) =>
  value === null ? undefined : (validate(value) ?? undefined);

/**
 * Início: mapa em tela cheia, cartão de busca no topo e um único painel com tudo o que a viagem
 * precisa (tipo de viagem, km por litro e preço do litro). O total aparece assim que os dados
 * estão completos. No computador o painel fica fixo à direita.
 */
export function HomePage() {
  const isMobile = useIsMobile();
  const draft = useTripDraftStore();
  const { result } = useTripCalculator();
  const routesState = useTripRoutes();
  const addTrip = useTripHistoryStore((s) => s.add);
  const geolocation = useGeolocation();

  const [snap, setSnap] = useState<SheetSnap>('open');
  const [sheetHeight, setSheetHeight] = useState(420);
  const [pickTarget, setPickTarget] = useState<PointTarget | null>(null);
  const [resolvingPoint, setResolvingPoint] = useState(false);
  const [savedSignature, setSavedSignature] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [toastKey, setToastKey] = useState(0);

  // ---- Pontos da viagem ----
  async function setPointFromCoordinates(target: PointTarget, coords: LatLng, source: 'gps' | 'map', stopIndex?: number) {
    setResolvingPoint(true);
    const point = await pointFromCoordinates(coords, source);
    setResolvingPoint(false);
    if (target === 'origin') draft.setOrigin(point);
    else if (target === 'destination') draft.setDestination(point);
    else if (stopIndex !== undefined) draft.setStop(stopIndex, point);
    else {
      const empty = useTripDraftStore.getState().stops.findIndex((stop) => stop === null);
      if (empty >= 0) draft.setStop(empty, point);
      else draft.addStop(point);
    }
  }

  async function handleUseMyLocation() {
    const coords = await geolocation.locate();
    if (coords) await setPointFromCoordinates('origin', coords, 'gps');
  }

  const mapRoutes = useMemo<MapRouteLine[]>(
    () =>
      // A volta é desenhada primeiro, para a ida (cor de destaque) ficar por cima.
      [...LEGS_BY_MODE[draft.mode]].reverse().flatMap((direction) => {
        const route = draft.routes[direction]?.routes[0];
        if (!route) return [];
        return [{ id: `${direction}-${route.index}`, encodedPolyline: route.encodedPolyline, color: LEG_COLORS[direction] }];
      }),
    [draft.mode, draft.routes],
  );

  // ---- Cálculo ----
  const estimate = result.status === 'ready' ? result.estimate : null;
  const signature = estimate ? estimateSignature(estimate) : null;
  const saved = signature !== null && savedSignature === signature;
  // Pendências exibidas como orientação (a rota em cálculo já tem o próprio aviso).
  const pending = result.status === 'incomplete' ? result.issues.filter((issue) => !issue.startsWith('Rota de')) : [];

  async function saveToHistory(target: TripEstimate) {
    setSaveError(null);
    try {
      await addTrip(createTripRecord({ draft, estimate: target }));
      setSavedSignature(estimateSignature(target));
      setToastKey(Date.now());
      hapticTap();
    } catch {
      setSaveError('Não foi possível salvar no histórico deste dispositivo.');
    }
  }

  const header = (
    <div className="flex items-baseline justify-between gap-3 pb-1">
      <h1 className="text-xl font-extrabold tracking-[-0.01em] text-ink">Sua viagem</h1>
      {estimate && isMobile && snap === 'peek' && (
        // Painel recolhido: o total continua visível no cabeçalho (aberto, o destaque fica no conteúdo).
        <span className="flex items-baseline gap-1.5 whitespace-nowrap" aria-hidden>
          <span className="text-xs font-semibold text-ink-3">Total</span>
          <span className="text-xl font-extrabold tracking-[-0.01em] text-accent-text">{formatCurrency(estimate.cost.fuelCost)}</span>
        </span>
      )}
    </div>
  );

  const content = (
    <div className="flex flex-col gap-3">
      <SegmentedControl<TripMode>
        label="Tipo de viagem"
        value={draft.mode}
        onChange={draft.setMode}
        options={(Object.keys(SHORT_MODE_LABELS) as TripMode[]).map((mode) => ({ value: mode, label: SHORT_MODE_LABELS[mode] }))}
      />

      <div className="grid grid-cols-2 gap-3">
        <DecimalInput
          label="Seu carro faz"
          suffix="km/l"
          placeholder="Ex.: 12"
          value={draft.kmPerLiter}
          onChange={draft.setKmPerLiter}
          error={fieldError(draft.kmPerLiter, validateKmPerLiter)}
        />
        <DecimalInput
          label="Preço do litro"
          prefix="R$"
          placeholder="0,00"
          value={draft.pricePerLiter}
          onChange={draft.setPricePerLiter}
          error={fieldError(draft.pricePerLiter, validatePrice)}
        />
      </div>

      {draft.stops.length > 0 && draft.mode !== 'outbound' && (
        <Toggle
          label="Voltar passando pelas paradas"
          description={draft.returnViaStops ? 'A volta refaz as paradas na ordem inversa.' : 'A volta vai direto do destino à origem.'}
          checked={draft.returnViaStops}
          onChange={draft.setReturnViaStops}
        />
      )}

      {geolocation.error && <Alert tone="warning">{geolocation.error}</Alert>}
      {routesState.loading && <Spinner size="sm" label="Calculando o caminho mais rápido…" />}
      {routesState.error && (
        <Alert tone="error" action={<Button size="sm" variant="ghost" onClick={routesState.retry}>Tentar de novo</Button>}>
          {routesState.error}
        </Alert>
      )}

      {estimate ? (
        <TripSummary estimate={estimate} />
      ) : (
        pending.length > 0 && (
          <div className="rounded-2xl border border-dashed border-line px-4 py-3">
            <p className="text-[13px] font-bold text-ink-2">Para ver quanto vai gastar:</p>
            <ul className="mt-1 list-inside list-disc text-[13px] text-ink-3">
              {pending.map((issue) => <li key={issue}>{issue}</li>)}
            </ul>
          </div>
        )
      )}
      {saveError && <Alert tone="error">{saveError}</Alert>}
    </div>
  );

  const footer = estimate ? (
    <Button
      size="lg"
      className="w-full"
      icon={saved ? <Check size={18} /> : undefined}
      disabled={saved}
      onClick={() => void saveToHistory(estimate)}
    >
      {saved ? 'Salva em Minhas Viagens' : 'Salvar viagem'}
    </Button>
  ) : undefined;

  const locateButton = (
    <button
      type="button"
      aria-label="Usar minha localização como origem"
      onClick={() => void handleUseMyLocation()}
      disabled={geolocation.loading}
      className="grid size-12 place-items-center rounded-full bg-surface text-accent-text shadow-[0_4px_14px_var(--color-shadow)]"
    >
      {geolocation.loading ? <Spinner size="sm" /> : <LocateFixed size={22} />}
    </button>
  );

  const chip = 'pointer-events-auto flex h-8 items-center gap-1.5 rounded-2xl bg-surface px-3 text-[13px] font-semibold text-ink shadow-[0_2px_10px_var(--color-shadow)]';
  // Com o painel aberto em tela baixa não sobra mapa para o botão (ele cobriria o cartão de busca).
  const roomForLocate = typeof window === 'undefined' || snap === 'peek' || window.innerHeight - sheetHeight - 62 > 200;
  const fitPadding = isMobile ? mobileFitPadding(sheetHeight, draft.stops.length) : { top: 60, bottom: 60, left: 450, right: 470 };

  return (
    <div className="relative h-dvh overflow-hidden">
      <div className="absolute inset-0">
        <TripMap
          fullBleed
          className="h-full w-full"
          origin={draft.origin}
          destination={draft.destination}
          stops={draft.stops}
          routes={mapRoutes}
          pickTarget={pickTarget}
          fitPadding={fitPadding}
          onPick={(target, coords) => {
            setPickTarget(null);
            void setPointFromCoordinates(target, coords, 'map');
          }}
          onMarkerMove={(target, coords) => void setPointFromCoordinates(target, coords, 'map')}
          onStopMove={(index, coords) => void setPointFromCoordinates('stop', coords, 'map', index)}
        />
      </div>

      {/* Cartão de busca e atalhos sobre o mapa */}
      <div className="pointer-events-none absolute inset-x-3 top-[calc(env(safe-area-inset-top)+8px)] z-30 flex flex-col items-start gap-1.5 md:inset-x-auto md:top-4 md:left-4 md:w-[400px]">
        <TripSearchCard className="pointer-events-auto w-full" onOriginChange={draft.setOrigin} onDestinationChange={draft.setDestination} />
        <div className="mt-1.5 flex flex-col items-start gap-1.5">
          {isGoogleMapsConfigured && (
            <>
              <button type="button" className={chip} aria-pressed={pickTarget === 'origin'} onClick={() => setPickTarget(pickTarget === 'origin' ? null : 'origin')}>
                <span className="size-2 rounded-full bg-accent" aria-hidden /> Marcar origem
              </button>
              <button type="button" className={chip} aria-pressed={pickTarget === 'destination'} onClick={() => setPickTarget(pickTarget === 'destination' ? null : 'destination')}>
                <span className="size-2 rounded-[2px] bg-orange" aria-hidden /> Marcar destino
              </button>
            </>
          )}
          {draft.stops.length < MAX_STOPS && (
            <button type="button" className={chip} onClick={() => draft.addStop()}>
              <Plus size={14} className="text-ink-3" aria-hidden /> Adicionar parada
            </button>
          )}
        </div>
        {(pickTarget || resolvingPoint) && (
          <div className="pointer-events-auto mt-1 flex items-center gap-2 rounded-2xl bg-ink px-3 py-2 text-[13px] font-semibold text-bg animate-fade-in">
            {resolvingPoint ? <Spinner size="sm" /> : null}
            {pickTarget ? `Toque no mapa para definir ${pickTarget === 'origin' ? 'a origem' : pickTarget === 'stop' ? 'a parada' : 'o destino'}.` : 'Buscando endereço…'}
            {pickTarget && (
              <button type="button" aria-label="Cancelar marcação no mapa" onClick={() => setPickTarget(null)} className="grid size-6 place-items-center rounded-full">
                <X size={14} />
              </button>
            )}
          </div>
        )}
      </div>

      {!isMobile && <div className="absolute right-[452px] bottom-6 z-20">{locateButton}</div>}

      <MapSheet label="Cálculo da viagem" docked={!isMobile} snap={snap} onSnapChange={setSnap} header={header} footer={footer} above={roomForLocate ? locateButton : undefined} onHeightChange={setSheetHeight}>
        {content}
      </MapSheet>

      {toastKey > 0 && (
        <div
          key={toastKey}
          role="status"
          onAnimationEnd={() => setToastKey(0)}
          style={{ animationDuration: `${TOAST_MS}ms` }}
          className="pointer-events-none fixed inset-x-0 top-[calc(env(safe-area-inset-top)+12px)] z-50 mx-auto w-fit rounded-[14px] bg-ink px-4 py-3 text-sm font-bold text-bg shadow-lg animate-toast"
        >
          Viagem salva em Minhas Viagens
        </div>
      )}
    </div>
  );
}
