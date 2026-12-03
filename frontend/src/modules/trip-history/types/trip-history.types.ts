import type { GeoPoint } from '@qvg/shared';
import type { TripRoutesState } from '@/modules/routes/types/route.types';
import type { LegCost, LegDirection, TripMode } from '@/modules/trip-calculator/types/trip.types';

/** Viagem salva. Guarda as rotas para permitir refazer o cálculo offline. */
export interface TripRecord {
  id: string;
  createdAt: string;
  origin: GeoPoint;
  destination: GeoPoint;
  /** Paradas intermediárias (ausente em registros anteriores a este recurso). */
  stops?: GeoPoint[];
  returnViaStops?: boolean;
  mode: TripMode;
  routes: TripRoutesState;
  /** Registros antigos guardavam rotas alternativas e qual foi escolhida. */
  selectedRoute?: Record<LegDirection, number>;
  kmPerLiter: number;
  pricePerLiter: number;
  totals: {
    legs: LegCost[];
    distanceKm: number;
    durationSeconds: number;
    liters: number;
    /** Custo total arredondado a 2 casas. */
    total: number;
  };
}

export interface TripHistoryStats {
  count: number;
  totalCost: number;
  totalDistanceKm: number;
  totalLiters: number;
  averageCost: number;
  averageCostPerKm: number;
}
