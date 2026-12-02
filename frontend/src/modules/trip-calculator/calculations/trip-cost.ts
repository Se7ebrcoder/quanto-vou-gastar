import type { LegCost, SegmentCost, SegmentInput, TripCostResult, TripLegInput } from '../types/trip.types';
import { CalculationError, assertNonNegative, assertPositive } from './calculation-error';
import { litersNeeded, metersToKm } from './fuel-consumption';

/** Custo = litros × preço por litro (precisão interna preservada). */
export function fuelCost(liters: number, pricePerLiter: number): number {
  assertNonNegative(liters, 'A quantidade de litros não pode ser negativa.');
  assertNonNegative(pricePerLiter, 'O preço não pode ser negativo.');
  return liters * pricePerLiter;
}

/** Litros e custo de cada trecho entre paradas, com o mesmo consumo e preço do sentido. */
export function calculateSegments(segments: SegmentInput[], kmPerLiter: number, pricePerLiter: number): SegmentCost[] {
  return segments.map((segment) => {
    const distanceKm = metersToKm(segment.distanceMeters);
    const liters = litersNeeded(distanceKm, kmPerLiter);
    return {
      from: segment.from,
      to: segment.to,
      distanceKm,
      durationSeconds: segment.durationSeconds,
      liters,
      cost: fuelCost(liters, pricePerLiter),
    };
  });
}

/**
 * Calcula cada trecho separadamente (ida e volta podem ter distâncias diferentes)
 * e consolida os totais.
 */
export function calculateTripCost(params: {
  legs: TripLegInput[];
  kmPerLiter: number;
  pricePerLiter: number;
}): TripCostResult {
  const { legs, kmPerLiter, pricePerLiter } = params;
  if (legs.length === 0) throw new CalculationError('Nenhum trecho de rota para calcular.');
  assertPositive(kmPerLiter, 'O consumo deve ser maior que zero.');
  assertPositive(pricePerLiter, 'O preço por litro deve ser maior que zero.');

  const legCosts: LegCost[] = legs.map((leg) => {
    assertPositive(leg.distanceMeters, 'A distância do trecho deve ser maior que zero.');
    const distanceKm = metersToKm(leg.distanceMeters);
    const liters = litersNeeded(distanceKm, kmPerLiter);
    return {
      direction: leg.direction,
      distanceKm,
      durationSeconds: leg.durationSeconds,
      liters,
      cost: fuelCost(liters, pricePerLiter),
      segments: leg.segments?.length ? calculateSegments(leg.segments, kmPerLiter, pricePerLiter) : undefined,
    };
  });

  const sum = (pick: (leg: LegCost) => number) => legCosts.reduce((acc, leg) => acc + pick(leg), 0);
  return {
    legs: legCosts,
    totalDistanceKm: sum((l) => l.distanceKm),
    totalDurationSeconds: sum((l) => l.durationSeconds),
    totalLiters: sum((l) => l.liters),
    fuelCost: sum((l) => l.cost),
    kmPerLiter,
    pricePerLiter,
  };
}
