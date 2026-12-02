import type { GeoPoint } from '@qvg/shared';
import type { FuelType } from '@/modules/fuel/types/fuel.types';
import type { AdditionalExpenses } from '@/modules/passengers/types/passengers.types';
import type { TripRoutesState } from '@/modules/routes/types/route.types';
import type { LegCost, LegDirection, TripMode } from '@/modules/trip-calculator/types/trip.types';
import type { ConsumptionProfile } from '@/modules/vehicles/types/vehicle.types';

/** Simulação salva. Guarda as rotas para permitir refazer o cálculo offline. */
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
  selectedRoute: Record<LegDirection, number>;
  vehicle: { id: string; name: string } | null;
  fuelType: FuelType | null;
  consumptionProfile: ConsumptionProfile;
  kmPerLiter: number;
  pricePerLiter: number;
  passengers: number;
  includeDriver: boolean;
  participants: number;
  expenses: AdditionalExpenses;
  totals: {
    legs: LegCost[];
    distanceKm: number;
    durationSeconds: number;
    liters: number;
    /** Valores monetários arredondados a 2 casas. */
    fuelCost: number;
    expensesTotal: number;
    total: number;
    perPerson: number | null;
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
