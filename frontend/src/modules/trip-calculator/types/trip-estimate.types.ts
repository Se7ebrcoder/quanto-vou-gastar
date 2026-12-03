import type { RouteOption } from '@qvg/shared';
import type { LegDirection, TripCostResult, TripMode } from './trip.types';

export interface SelectedLeg {
  direction: LegDirection;
  route: RouteOption;
}

/** Estimativa da viagem: rota mais rápida de cada sentido + consumo (km/l) + preço do litro. */
export interface TripEstimate {
  mode: TripMode;
  legs: SelectedLeg[];
  kmPerLiter: number;
  pricePerLiter: number;
  cost: TripCostResult;
}

export type TripEstimateResult =
  | { status: 'ready'; estimate: TripEstimate }
  | { status: 'incomplete'; issues: string[] };
