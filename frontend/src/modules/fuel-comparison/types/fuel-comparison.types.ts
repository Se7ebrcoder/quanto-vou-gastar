import type { FuelType } from '@/modules/fuel/types/fuel.types';

export interface FuelOptionInput {
  fuelType: FuelType;
  kmPerLiter: number;
  pricePerLiter: number;
}

export interface FuelOptionResult extends FuelOptionInput {
  distanceKm: number;
  liters: number;
  cost: number;
  /** Custo por km rodado. */
  costPerKm: number;
  /** Diferença em relação à opção mais barata (R$). */
  differenceFromCheapest: number;
  /** Quanto se economiza escolhendo a mais barata no lugar desta (%). */
  savingsPercentVsThis: number;
  isCheapest: boolean;
}

export interface FuelComparisonResult {
  options: FuelOptionResult[];
  cheapest: FuelOptionResult;
  mostExpensive: FuelOptionResult;
  /** Economia máxima: mais cara − mais barata (R$). */
  maxSavings: number;
  /** Economia máxima em % sobre a mais cara. */
  maxSavingsPercent: number;
}
