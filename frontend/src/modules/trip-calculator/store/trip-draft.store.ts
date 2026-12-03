import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { GeoPoint } from '@qvg/shared';
import type { LegRoutes, TripRoutesState } from '@/modules/routes/types/route.types';
import { MAX_STOPS, type TripPoints } from '@/modules/routes/utils/waypoints';
import type { LegDirection, TripMode } from '../types/trip.types';

/**
 * Viagem em preparação (persistida para não se perder ao recarregar).
 * Consumo e preço continuam preenchidos para as próximas viagens.
 */
export interface TripDraft {
  origin: GeoPoint | null;
  destination: GeoPoint | null;
  /** Paradas intermediárias na ordem de visita. null = parada adicionada ainda não preenchida. */
  stops: Array<GeoPoint | null>;
  /** Na volta, repassar pelas paradas (ordem inversa). Padrão: volta direta. */
  returnViaStops: boolean;
  mode: TripMode;
  /** Quantos km o carro faz com 1 litro. */
  kmPerLiter: number | null;
  /** Preço do litro de combustível. */
  pricePerLiter: number | null;
  /** Rota mais rápida de cada sentido, calculada pelo Google. */
  routes: TripRoutesState;
}

interface TripDraftActions {
  setOrigin: (point: GeoPoint | null) => void;
  setDestination: (point: GeoPoint | null) => void;
  swapPoints: () => void;
  addStop: (point?: GeoPoint | null) => void;
  setStop: (index: number, point: GeoPoint | null) => void;
  removeStop: (index: number) => void;
  moveStop: (index: number, offset: -1 | 1) => void;
  setReturnViaStops: (value: boolean) => void;
  setMode: (mode: TripMode) => void;
  setKmPerLiter: (value: number | null) => void;
  setPricePerLiter: (value: number | null) => void;
  setLegRoutes: (leg: LegRoutes) => void;
  loadDraft: (draft: Partial<TripDraft>) => void;
  reset: () => void;
}

const EMPTY_ROUTES: TripRoutesState = { outbound: null, return: null };
/** Qualquer mudança nos pontos invalida as rotas (elas são recalculadas automaticamente). */
const ROUTES_RESET = { routes: EMPTY_ROUTES };

export const initialTripDraft: TripDraft = {
  origin: null,
  destination: null,
  stops: [],
  returnViaStops: false,
  mode: 'round',
  kmPerLiter: null,
  pricePerLiter: null,
  routes: EMPTY_ROUTES,
};

/** Rascunho salvo pela versão anterior do app (com veículos, preços por combustível e rotas alternativas). */
interface DraftV1 extends Partial<Omit<TripDraft, 'kmPerLiter' | 'pricePerLiter'>> {
  customKmPerLiter?: number | null;
  selectedRoute?: Record<LegDirection, number>;
}

/** Converte o rascunho da versão anterior: mantém pontos e rotas e usa o consumo personalizado, se houver. */
export function migrateDraftV1(old: DraftV1): TripDraft {
  const keepSelected = (direction: LegDirection): LegRoutes | null => {
    const leg = old.routes?.[direction];
    if (!leg) return null;
    const chosen = leg.routes[old.selectedRoute?.[direction] ?? 0] ?? leg.routes[0];
    return chosen ? { ...leg, routes: [chosen] } : null;
  };
  return {
    ...initialTripDraft,
    origin: old.origin ?? null,
    destination: old.destination ?? null,
    stops: old.stops ?? [],
    returnViaStops: old.returnViaStops ?? false,
    mode: old.mode ?? 'round',
    kmPerLiter: old.customKmPerLiter ?? null,
    routes: { outbound: keepSelected('outbound'), return: keepSelected('return') },
  };
}

export const useTripDraftStore = create<TripDraft & TripDraftActions>()(
  persist(
    (set) => ({
      ...initialTripDraft,
      setOrigin: (origin) => set({ origin, ...ROUTES_RESET }),
      setDestination: (destination) => set({ destination, ...ROUTES_RESET }),
      swapPoints: () =>
        set((s) => {
          const swapped = { origin: s.destination, destination: s.origin, stops: [...s.stops].reverse() };
          // A volta antiga só equivale à nova ida se percorre os mesmos pontos (sem paradas, ou volta pelas paradas).
          const reusable = s.stops.length === 0 || s.returnViaStops;
          if (!reusable) return { ...swapped, ...ROUTES_RESET };
          return {
            ...swapped,
            routes: {
              outbound: s.routes.return && { ...s.routes.return, direction: 'outbound' },
              return: s.routes.outbound && { ...s.routes.outbound, direction: 'return' },
            },
          };
        }),
      addStop: (point = null) =>
        set((s) => (s.stops.length >= MAX_STOPS ? {} : { stops: [...s.stops, point], ...(point ? ROUTES_RESET : {}) })),
      setStop: (index, point) => set((s) => ({ stops: s.stops.map((p, i) => (i === index ? point : p)), ...ROUTES_RESET })),
      removeStop: (index) =>
        set((s) => ({ stops: s.stops.filter((_, i) => i !== index), ...(s.stops[index] ? ROUTES_RESET : {}) })),
      moveStop: (index, offset) =>
        set((s) => {
          const target = index + offset;
          if (target < 0 || target >= s.stops.length) return {};
          const stops = [...s.stops];
          [stops[index], stops[target]] = [stops[target]!, stops[index]!];
          return { stops, ...ROUTES_RESET };
        }),
      setReturnViaStops: (returnViaStops) => set((s) => ({ returnViaStops, routes: { ...s.routes, return: null } })),
      setMode: (mode) => set({ mode }),
      setKmPerLiter: (kmPerLiter) => set({ kmPerLiter }),
      setPricePerLiter: (pricePerLiter) => set({ pricePerLiter }),
      setLegRoutes: (leg) => set((s) => ({ routes: { ...s.routes, [leg.direction]: leg } })),
      loadDraft: (draft) => set({ ...initialTripDraft, ...draft }),
      reset: () => set({ ...initialTripDraft }),
    }),
    {
      name: 'qvg-trip-draft',
      version: 2,
      migrate: (persisted, version) => (version < 2 ? migrateDraftV1((persisted ?? {}) as DraftV1) : (persisted as TripDraft)),
    },
  ),
);

/** Rota usada em um sentido: sempre a mais rápida (a primeira devolvida pelo Google). */
export function legRoute(draft: Pick<TripDraft, 'routes'>, direction: LegDirection) {
  return draft.routes[direction]?.routes[0] ?? null;
}

/** Pontos completos da viagem, ou null enquanto origem, destino ou alguma parada não estiver definida. */
export function tripPoints(draft: Pick<TripDraft, 'origin' | 'destination' | 'stops' | 'returnViaStops'>): TripPoints | null {
  if (!draft.origin || !draft.destination || draft.stops.some((stop) => stop === null)) return null;
  return {
    origin: draft.origin,
    destination: draft.destination,
    stops: draft.stops as GeoPoint[],
    returnViaStops: draft.returnViaStops,
  };
}
