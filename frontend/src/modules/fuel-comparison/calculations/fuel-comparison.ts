import { CalculationError, assertPositive } from '@/modules/trip-calculator/calculations/calculation-error';
import { litersNeeded } from '@/modules/trip-calculator/calculations/fuel-consumption';
import { fuelCost } from '@/modules/trip-calculator/calculations/trip-cost';
import type { FuelComparisonResult, FuelOptionInput, FuelOptionResult } from '../types/fuel-comparison.types';

/**
 * Compara o custo de uma mesma distância com diferentes combustíveis,
 * usando o consumo REAL informado para cada um (não aplica a regra dos 70%).
 * Resultado ordenado do mais barato para o mais caro.
 */
export function compareFuels(distanceKm: number, inputs: FuelOptionInput[]): FuelComparisonResult {
  assertPositive(distanceKm, 'Informe uma distância maior que zero.');
  if (inputs.length < 2) throw new CalculationError('Selecione ao menos dois combustíveis para comparar.');

  const computed = inputs.map((input) => {
    assertPositive(input.kmPerLiter, 'O consumo deve ser maior que zero.');
    assertPositive(input.pricePerLiter, 'O preço deve ser maior que zero.');
    const liters = litersNeeded(distanceKm, input.kmPerLiter);
    const cost = fuelCost(liters, input.pricePerLiter);
    return { ...input, distanceKm, liters, cost, costPerKm: cost / distanceKm };
  });

  const sorted = [...computed].sort((a, b) => a.cost - b.cost);
  const cheapestCost = sorted[0]!.cost;
  const options: FuelOptionResult[] = sorted.map((option) => ({
    ...option,
    differenceFromCheapest: option.cost - cheapestCost,
    savingsPercentVsThis: option.cost > 0 ? ((option.cost - cheapestCost) / option.cost) * 100 : 0,
    isCheapest: option.cost === cheapestCost,
  }));

  const cheapest = options[0]!;
  const mostExpensive = options[options.length - 1]!;
  const maxSavings = mostExpensive.cost - cheapest.cost;
  return {
    options,
    cheapest,
    mostExpensive,
    maxSavings,
    maxSavingsPercent: mostExpensive.cost > 0 ? (maxSavings / mostExpensive.cost) * 100 : 0,
  };
}

/** Razão preço etanol ÷ gasolina, exibida apenas como referência informativa. */
export function priceRatio(ethanolPrice: number, gasolinePrice: number): number {
  assertPositive(gasolinePrice, 'Preço da gasolina inválido.');
  return (ethanolPrice / gasolinePrice) * 100;
}

/** Razão de rendimento etanol ÷ gasolina do próprio veículo — o ponto de equilíbrio real. */
export function breakEvenRatio(ethanolKmPerLiter: number, gasolineKmPerLiter: number): number {
  assertPositive(gasolineKmPerLiter, 'Consumo da gasolina inválido.');
  return (ethanolKmPerLiter / gasolineKmPerLiter) * 100;
}
