import { assertNonNegative, assertPositive } from './calculation-error';

export const metersToKm = (meters: number): number => meters / 1000;

/**
 * Litros necessários = distância (km) ÷ consumo (km/l).
 * A distância deve vir de uma rota real pelas vias — nunca de linha reta.
 */
export function litersNeeded(distanceKm: number, kmPerLiter: number): number {
  assertNonNegative(distanceKm, 'A distância não pode ser negativa.');
  assertPositive(kmPerLiter, 'O consumo deve ser maior que zero.');
  return distanceKm / kmPerLiter;
}
