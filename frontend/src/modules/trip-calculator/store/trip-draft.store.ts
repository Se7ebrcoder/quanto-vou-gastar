import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { GeoPoint } from '@qvg/shared';
import type { FuelType } from '@/modules/fuel/types/fuel.types';
import { EMPTY_EXPENSES } from '@/modules/passengers/calculations/cost-split';
import type { AdditionalExpenses } from '@/modules/passengers/types/passengers.types';
import type { LegRoutes, TripRoutesState } from '@/modules/routes/types/route.types';
import { MAX_STOPS, type TripPoints } from '@/modules/routes/utils/waypoints';
import { getCompatibleFuels } from '@/modules/vehicles/calculations/consumption';
import type { ConsumptionProfile, Vehicle } from '@/modules/vehicles/types/vehicle.types';
import type { LegDirection, TripMode } from '../types/trip.types';

/** Estado da simulação em andamento (persistido para não se perder ao recarregar). */
export interface TripDraft {
  origin: GeoPoint | null;
  destination: GeoPoint | null;
  /** Paradas intermediárias na ordem de visita. null = parada adicionada ainda não preenchida. */
  stops: Array<GeoPoint | null>;
  /** Na volta, repassar pelas paradas (ordem inversa). Padrão: volta direta. */
  returnViaStops: boolean;
  mode: TripMode;
  vehicleId: string | null;
  fuelType: FuelType | null;
  consumptionProfile: ConsumptionProfile;
  customKmPerLiter: number | null;
  passengers: number;
  includeDriver: boolean;
  expenses: AdditionalExpenses;
  routes: TripRoutesState;
  selectedRoute: Record<LegDirection, number>;
  /** Indica que o usuário pediu o resultado (botão Calcular). */
  showResults: boolean;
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
  selectVehicle: (vehicle: Vehicle | null) => void;
  setFuelType: (fuel: FuelType) => void;
  setConsumptionProfile: (profile: ConsumptionProfile) => void;
  setCustomKmPerLiter: (value: number | null) => void;
  setPassengers: (value: number) => void;
  setIncludeDriver: (value: boolean) => void;
  setExpense: (key: keyof AdditionalExpenses, value: number) => void;
  setLegRoutes: (leg: LegRoutes) => void;
  selectRoute: (direction: LegDirection, index: number) => void;
  setShowResults: (value: boolean) => void;
  loadDraft: (draft: Partial<TripDraft>) => void;
  reset: () => void;
}

const EMPTY_ROUTES: TripRoutesState = { outbound: null, return: null };
/** Qualquer mudança nos pontos invalida as rotas (elas são recalculadas automaticamente). */
const ROUTES_RESET = { routes: EMPTY_ROUTES, selectedRoute: { outbound: 0, return: 0 } };

export const initialTripDraft: TripDraft = {
  origin: null,
  destination: null,
  stops: [],
  returnViaStops: false,
  mode: 'round',
  vehicleId: null,
  fuelType: 'gasolina_comum',
  consumptionProfile: 'highway',
  customKmPerLiter: null,
  passengers: 0,
  includeDriver: true,
  expenses: EMPTY_EXPENSES,
  routes: EMPTY_ROUTES,
  selectedRoute: { outbound: 0, return: 0 },
  showResults: false,
};

export const useTripDraftStore = create<TripDraft & TripDraftActions>()(
  persist(
    (set) => ({
      ...initialTripDraft,
      // Alterar um ponto invalida as rotas calculadas (serão recalculadas automaticamente).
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
            selectedRoute: { outbound: s.selectedRoute.return, return: s.selectedRoute.outbound },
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
      setReturnViaStops: (returnViaStops) =>
        set((s) => ({ returnViaStops, routes: { ...s.routes, return: null }, selectedRoute: { ...s.selectedRoute, return: 0 } })),
      setMode: (mode) => set({ mode }),
      selectVehicle: (vehicle) =>
        set((s) => {
          if (!vehicle) return { vehicleId: null, consumptionProfile: 'custom' };
          const compatible = getCompatibleFuels(vehicle);
          const fuelType = s.fuelType && compatible.includes(s.fuelType) ? s.fuelType : (compatible[0] ?? null);
          return {
            vehicleId: vehicle.id,
            fuelType,
            consumptionProfile: s.consumptionProfile === 'custom' ? 'highway' : s.consumptionProfile,
          };
        }),
      setFuelType: (fuelType) => set({ fuelType }),
      setConsumptionProfile: (consumptionProfile) => set({ consumptionProfile }),
      setCustomKmPerLiter: (customKmPerLiter) => set({ customKmPerLiter }),
      setPassengers: (passengers) => set({ passengers }),
      setIncludeDriver: (includeDriver) => set({ includeDriver }),
      setExpense: (key, value) => set((s) => ({ expenses: { ...s.expenses, [key]: value } })),
      setLegRoutes: (leg) => set((s) => ({ routes: { ...s.routes, [leg.direction]: leg } })),
      selectRoute: (direction, index) => set((s) => ({ selectedRoute: { ...s.selectedRoute, [direction]: index } })),
      setShowResults: (showResults) => set({ showResults }),
      loadDraft: (draft) => set({ ...initialTripDraft, ...draft }),
      reset: () => set({ ...initialTripDraft }),
    }),
    { name: 'qvg-trip-draft', version: 1 },
  ),
);

/** Rota selecionada de um trecho, se já calculada. */
export function selectedLegRoute(draft: Pick<TripDraft, 'routes' | 'selectedRoute'>, direction: LegDirection) {
  const leg = draft.routes[direction];
  if (!leg) return null;
  return leg.routes[draft.selectedRoute[direction]] ?? leg.routes[0] ?? null;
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
