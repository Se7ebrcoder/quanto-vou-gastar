import type { RouteOption } from '@qvg/shared';
import type { LegDirection } from '@/modules/trip-calculator/types/trip.types';

/** Rotas calculadas para um trecho (principal + alternativas). */
export interface LegRoutes {
  direction: LegDirection;
  routes: RouteOption[];
  calculatedAt: string;
}

export interface TripRoutesState {
  outbound: LegRoutes | null;
  return: LegRoutes | null;
}
