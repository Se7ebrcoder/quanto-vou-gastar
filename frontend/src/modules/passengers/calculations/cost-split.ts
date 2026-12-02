import { CalculationError, assertNonNegative } from '@/modules/trip-calculator/calculations/calculation-error';
import type { AdditionalExpenses, CostSplitInput, CostSplitResult } from '../types/passengers.types';

export const MAX_PASSENGERS = 60;

export const EMPTY_EXPENSES: AdditionalExpenses = { tolls: 0, parking: 0, food: 0, other: 0 };

export function totalExpenses(expenses: AdditionalExpenses): number {
  return Object.entries(expenses).reduce((sum, [key, value]) => {
    assertNonNegative(value, `A despesa "${key}" não pode ser negativa.`);
    return sum + value;
  }, 0);
}

/** Número de pessoas que dividem a conta. */
export function countParticipants(passengers: number, includeDriver: boolean): number {
  if (!Number.isInteger(passengers) || passengers < 0 || passengers > MAX_PASSENGERS) {
    throw new CalculationError(`A quantidade de passageiros deve ser um número inteiro entre 0 e ${MAX_PASSENGERS}.`);
  }
  return passengers + (includeDriver ? 1 : 0);
}

/**
 * Custo total = combustível + despesas adicionais.
 * Valor individual = custo total ÷ participantes.
 */
export function splitTripCost(input: CostSplitInput): CostSplitResult {
  assertNonNegative(input.fuelCost, 'O custo de combustível não pode ser negativo.');
  const expensesTotal = totalExpenses(input.expenses);
  const participants = countParticipants(input.passengers, input.includeDriver);
  const total = input.fuelCost + expensesTotal;
  return {
    fuelCost: input.fuelCost,
    expensesTotal,
    total,
    participants,
    perPerson: participants > 0 ? total / participants : null,
  };
}
