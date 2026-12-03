import { useCallback, useMemo, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router';
import { Check, LocateFixed, Plus, X } from 'lucide-react';
import type { LatLng } from '@qvg/shared';
import { Alert } from '@/components/feedback/Alert';
import { Spinner } from '@/components/feedback/Spinner';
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
import { PassengersSection } from '@/modules/passengers/components/PassengersSection';
import { RouteOptions } from '@/modules/routes/components/RouteOptions';
import { useTripRoutes } from '@/modules/routes/hooks/useTripRoutes';
import { MAX_STOPS } from '@/modules/routes/utils/waypoints';
import { createTripRecord } from '@/modules/trip-history/services/trip-history.service';
import { useTripHistoryStore } from '@/modules/trip-history/store/trip-history.store';
import { formatCurrency } from '@/utils/format';
import { hapticTap } from '@/utils/haptics';
import { TripSearchCard } from '../components/TripSearchCard';
import { TripSummary } from '../components/TripSummary';
import { VehicleFuelSection } from '../components/VehicleFuelSection';
import { LEGS_BY_MODE } from '../constants/trip.constants';
import { useTripCalculator } from '../hooks/useTripCalculator';
import { selectedLegRoute, useTripDraftStore } from '../store/trip-draft.store';
import type { TripEstimate } from '../types/trip-estimate.types';
import type { TripMode } from '../types/trip.types';
import { validateTripPoints } from '../validators/trip.validator';

/** Passos do fluxo. O passo fica na URL (?passo=2), então o botão Voltar do aparelho funciona. */
const STEPS = ['Rota', 'Veículo e preço', 'Passageiros', 'Resultado'] as const;
const SHORT_MODE_LABELS: Record<TripMode, string> = { outbound: 'Só ida', return: 'Só volta', round: 'Ida e volta' };
const LEG_COLORS = { outbound: 'accent', return: 'orange' } as const;
const TOAST_MS = 2200;

/** Estado do histórico do navegador: quantos passos foram empilhados (para o Voltar do aparelho). */
interface WizardHistoryState {
  wizardDepth?: number;
}

/** Assinatura da estimativa para saber se já foi salva no histórico. */
/**
 * Margens do enquadramento no celular: a rota fica na faixa de mapa entre o cartão de busca
 * (em cima) e o painel deslizante (embaixo). Acompanha a altura atual do painel e da tela;
 * margens maiores que a tela fariam o Google desistir e mostrar o mundo inteiro.
 */
function mobileFitPadding(snap: SheetSnap, stopCount: number): google.maps.Padding {
  const height = typeof window === 'undefined' ? 800 : window.innerHeight;
  const half = Math.min(360, height * 0.52);
  // Em tela cheia o mapa quase não aparece: mantém o enquadramento da altura "meio".
  const sheet = snap === 'peek' ? 170 : half;
  const bottom = Math.round(sheet + 62 + 16); // painel + barra de abas + folga
  // Cartão de busca + altura do pino (ele "sobe" a partir do ponto). Os atalhos podem ficar sobre a rota.
  const card = 118 + stopCount * 48 + 46;
  const top = Math.max(card, Math.min(card + 90, height - bottom - 160));
  return { top, bottom, left: 40, right: 40 };
}

const estimateSignature =(estimate: TripEstimate) =>
  JSON.stringify([estimate.mode, estimate.cost.legs.map((l) => l.segments?.map((s) => s.from + s.to)), estimate.legs.map((l) => l.route.encodedPolyline.length + ':' + l.route.distanceMeters), estimate.consumption.kmPerLiter, estimate.pricePerLiter, estimate.split]);

/** Mensagens que pertencem ao passo "Rota" (as demais são de veículo/preço). */
const isRouteIssue = (issue: string) => issue.startsWith('Rota de') || issue.startsWith('Defina') || issue.includes('parada') || issue.includes('mesmo ponto');

/**
 * Início: mapa em tela cheia, cartão de busca no topo e painel deslizante com o cálculo em 4 passos
 * (Rota → Veículo e preço → Passageiros → Resultado). No computador o painel fica fixo à direita.
 */
export function HomePage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const isMobile = useIsMobile();
  const draft = useTripDraftStore();
  const { result, vehicle } = useTripCalculator();
  const routesState = useTripRoutes();
  const addTrip = useTripHistoryStore((s) => s.add);
  const geolocation = useGeolocation();

  const [snap, setSnap] = useState<SheetSnap>(() => (searchParams.get('passo') === '4' ? 'full' : 'half'));
  const [pickTarget, setPickTarget] = useState<PointTarget | null>(null);
  const [resolvingPoint, setResolvingPoint] = useState(false);
  const [routeIssues, setRouteIssues] = useState<string[]>([]);
  const [savedSignature, setSavedSignature] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [toastKey, setToastKey] = useState(0);

  // ---- Passos (na URL) ----
  const stepParam = Number(searchParams.get('passo'));
  const step = stepParam >= 2 && stepParam <= 4 ? stepParam - 1 : 0;
  const wizardDepth = (location.state as WizardHistoryState | null)?.wizardDepth ?? 0;

  const pushStep = useCallback(
    (index: number) => setSearchParams({ passo: String(index + 1) }, { state: { wizardDepth: wizardDepth + 1 } satisfies WizardHistoryState }),
    [setSearchParams, wizardDepth],
  );
  /** Volta "levels" passos; se não foram empilhados aqui (ex.: link aberto direto), substitui a URL. */
  const popSteps = useCallback(
    (levels: number, target: number) => {
      if (wizardDepth >= levels) void navigate(-levels);
      else setSearchParams(target === 0 ? {} : { passo: String(target + 1) }, { replace: true, state: { wizardDepth: 0 } satisfies WizardHistoryState });
    },
    [navigate, setSearchParams, wizardDepth],
  );

  // ---- Pontos da viagem ----
  async function setPointFromCoordinates(target: PointTarget, coords: LatLng, source: 'gps' | 'map', stopIndex?: number) {
    setResolvingPoint(true);
    const point = await pointFromCoordinates(coords, source);
    setResolvingPoint(false);
    setRouteIssues([]);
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
        const leg = draft.routes[direction];
        if (!leg) return [];
        return leg.routes.map((route, index) => ({
          id: `${direction}-${route.index}`,
          encodedPolyline: route.encodedPolyline,
          selected: index === draft.selectedRoute[direction],
          color: LEG_COLORS[direction],
          onSelect: () => draft.selectRoute(direction, index),
        }));
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [draft.mode, draft.routes, draft.selectedRoute],
  );

  const suggestedTolls = useMemo(() => {
    let total = 0;
    let known = false;
    for (const direction of LEGS_BY_MODE[draft.mode]) {
      const toll = selectedLegRoute(draft, direction)?.tollEstimates?.find((t) => t.currencyCode === 'BRL');
      if (toll) {
        total += toll.amount;
        known = true;
      }
    }
    return known ? total : null;
  }, [draft]);

  // ---- Cálculo ----
  const estimate = result.status === 'ready' ? result.estimate : null;
  const signature = estimate ? estimateSignature(estimate) : null;
  const detailIssues = result.status === 'incomplete' ? result.issues.filter((issue) => !isRouteIssue(issue)) : [];

  async function saveToHistory(target: TripEstimate) {
    setSaveError(null);
    try {
      await addTrip(createTripRecord({ draft, estimate: target, vehicle }));
      setSavedSignature(estimateSignature(target));
      setToastKey(Date.now());
    } catch {
      setSaveError('Não foi possível salvar no histórico deste dispositivo.');
    }
  }

  function goNext() {
    if (step === 0) {
      const issues = validateTripPoints(draft);
      setRouteIssues(issues);
      if (issues.length > 0) return;
      pushStep(1);
    } else if (step === 1) {
      pushStep(2);
    } else if (step === 2) {
      if (result.status !== 'ready') return;
      draft.setShowResults(true);
      hapticTap();
      setSnap('full');
      pushStep(3);
      void saveToHistory(result.estimate);
    }
  }

  function goBack() {
    if (step > 0) popSteps(1, step - 1);
  }

  function editTrip() {
    setSnap('half');
    popSteps(3, 0);
  }

  const visibleLegs = LEGS_BY_MODE[draft.mode].map((d) => draft.routes[d]).filter((l) => l !== null);

  // ---- Conteúdo de cada passo ----
  const routeStep = (
    <div className="flex flex-col gap-3.5">
      <SegmentedControl<TripMode>
        label="Tipo de viagem"
        value={draft.mode}
        onChange={draft.setMode}
        options={(Object.keys(SHORT_MODE_LABELS) as TripMode[]).map((mode) => ({ value: mode, label: SHORT_MODE_LABELS[mode] }))}
      />
      {routeIssues.length > 0 && (
        <Alert tone="warning" title="Antes de continuar:">
          <ul className="list-inside list-disc">
            {routeIssues.map((issue) => <li key={issue}>{issue}</li>)}
          </ul>
        </Alert>
      )}
      {geolocation.error && <Alert tone="warning">{geolocation.error}</Alert>}
      {routesState.loading && <Spinner size="sm" label="Calculando rota pelas vias…" />}
      {routesState.error && (
        <Alert tone="error" action={<Button size="sm" variant="ghost" onClick={routesState.retry}>Tentar de novo</Button>}>
          {routesState.error}
        </Alert>
      )}
      {!draft.origin || !draft.destination ? (
        routeIssues.length === 0 && <p className="text-sm text-ink-2">Defina a origem e o destino no topo da tela para ver as rotas.</p>
      ) : (
        visibleLegs.map((leg) => <RouteOptions key={leg.direction} leg={leg} selectedIndex={draft.selectedRoute[leg.direction]} onSelect={draft.selectRoute} />)
      )}
      {draft.stops.length > 0 && draft.mode !== 'outbound' && (
        <Toggle
          label="Voltar passando pelas paradas"
          description={draft.returnViaStops ? 'A volta refaz as paradas na ordem inversa.' : 'A volta vai direto do destino à origem.'}
          checked={draft.returnViaStops}
          onChange={draft.setReturnViaStops}
        />
      )}
      {draft.stops.length > 0 && <p className="text-xs text-ink-3">Com paradas, o Google calcula um único caminho por sentido (sem rotas alternativas).</p>}
    </div>
  );

  const resultStep = (
    <>
      {estimate ? (
        <TripSummary
          estimate={estimate}
          vehicleName={vehicle?.name}
          actions={
            <div className="grid grid-cols-2 gap-2">
              <Button
                size="lg"
                className="col-span-2 min-h-[52px]"
                variant="primary"
                icon={savedSignature === signature ? <Check size={18} /> : undefined}
                disabled={savedSignature === signature}
                onClick={() => void saveToHistory(estimate)}
              >
                {savedSignature === signature ? 'Salva em Minhas Viagens' : 'Salvar viagem'}
              </Button>
              <Button variant="secondary" className="min-h-12" onClick={editTrip}>
                Editar viagem
              </Button>
              <Button variant="secondary" className="min-h-12" onClick={() => void navigate('/combustiveis')}>
                Comparar combustíveis
              </Button>
              <Button variant="secondary" className="col-span-2 min-h-12" onClick={() => void navigate('/postos')}>
                Postos no caminho
              </Button>
            </div>
          }
        />
      ) : (
        <Alert tone="info">O resumo será exibido assim que os dados estiverem completos.</Alert>
      )}
      {saveError && <Alert tone="error">{saveError}</Alert>}
    </>
  );

  const stepContent = [
    routeStep,
    <VehicleFuelSection key="vehicle" />,
    <PassengersSection
      key="people"
      passengers={draft.passengers}
      includeDriver={draft.includeDriver}
      expenses={draft.expenses}
      onPassengersChange={draft.setPassengers}
      onIncludeDriverChange={draft.setIncludeDriver}
      onExpenseChange={draft.setExpense}
      suggestedTolls={suggestedTolls}
    />,
    resultStep,
  ][step];

  const nextDisabled = (step === 1 && detailIssues.length > 0) || (step === 2 && result.status !== 'ready');
  const footer =
    step < 3 ? (
      <div className="flex flex-col gap-2">
        {nextDisabled && (step === 1 ? detailIssues : result.status === 'incomplete' ? result.issues : []).slice(0, 1).map((issue) => (
          <p key={issue} className="text-center text-xs text-ink-3">{issue}</p>
        ))}
        <div className="flex gap-2.5">
          {step > 0 && (
            <Button size="lg" variant="secondary" className="w-24 shrink-0 px-0" onClick={goBack}>
              Voltar
            </Button>
          )}
          <Button size="lg" className="flex-1" disabled={nextDisabled} loading={step === 0 && routesState.loading} onClick={goNext}>
            {step === 2 ? 'Calcular viagem' : 'Continuar'}
          </Button>
        </div>
      </div>
    ) : undefined;

  const header = (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-baseline justify-between gap-3">
        <h1 className="text-xl font-extrabold tracking-[-0.01em] text-ink">{STEPS[step]}</h1>
        {step === 3 && estimate ? (
          // Total sempre visível no cabeçalho, mesmo com o painel recolhido (o destaque fica no conteúdo).
          <span className="flex items-baseline gap-1.5 whitespace-nowrap" aria-hidden>
            <span className="text-xs font-semibold text-ink-3">Total</span>
            <span className="text-xl font-extrabold tracking-[-0.01em] text-accent-text">{formatCurrency(estimate.split.total)}</span>
          </span>
        ) : (
          <span className="text-[13px] font-semibold whitespace-nowrap text-ink-3">Passo {step + 1} de 4</span>
        )}
      </div>
      <div className="grid grid-cols-4 gap-1.5" aria-hidden>
        {STEPS.map((name, index) => (
          <span key={name} className={`h-1 rounded-sm transition-colors duration-300 ${index <= step ? 'bg-accent' : 'bg-line'}`} />
        ))}
      </div>
    </div>
  );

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
  const fitPadding = isMobile ? mobileFitPadding(snap, draft.stops.length) : { top: 60, bottom: 60, left: 450, right: 470 };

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
        <TripSearchCard
          className="pointer-events-auto w-full"
          onOriginChange={(point) => {
            setRouteIssues([]);
            draft.setOrigin(point);
          }}
          onDestinationChange={(point) => {
            setRouteIssues([]);
            draft.setDestination(point);
          }}
        />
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

      <MapSheet
        label="Cálculo da viagem"
        docked={!isMobile}
        snap={snap}
        onSnapChange={setSnap}
        header={header}
        footer={footer}
        above={locateButton}
        contentKey={step}
      >
        <div key={step} className="animate-fade-in">
          {stepContent}
        </div>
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
