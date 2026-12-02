import type { RouteOption } from '@qvg/shared';
import type { FuelType } from '@/modules/fuel/types/fuel.types';
import type { CostSplitResult } from '@/modules/passengers/types/passengers.types';
import type { ConsumptionProfile } from '@/modules/vehicles/types/vehicle.types';
import type { LegDirection, TripCostResult, TripMode } from './trip.types';

export interface SelectedLeg {
  direction: LegDirection;
  route: RouteOption;
}

export interface TripEstimate {
  mode: TripMode;
  legs: SelectedLeg[];
  fuelType: FuelType | null;
  consumption: { kmPerLiter: number; profileUsed: ConsumptionProfile; isFallback: boolean };
  pricePerLiter: number;
  cost: TripCostResult;
  split: CostSplitResult;
}

export type TripEstimateResult =
  | { status: 'ready'; estimate: TripEstimate }
  | { status: 'incomplete'; issues: string[] };
