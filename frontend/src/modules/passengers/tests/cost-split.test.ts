import { describe, expect, it } from 'vitest';
import { EMPTY_EXPENSES, countParticipants, splitTripCost } from '../calculations/cost-split';

describe('splitTripCost', () => {
  it('exemplo: R$ 240,00 entre 4 pessoas = R$ 60,00', () => {
    const result = splitTripCost({ fuelCost: 240, expenses: EMPTY_EXPENSES, passengers: 3, includeDriver: true });
    expect(result.participants).toBe(4);
    expect(result.perPerson).toBe(60);
  });

  it('soma despesas adicionais ao combustível', () => {
    const result = splitTripCost({
      fuelCost: 120,
      expenses: { tolls: 30, parking: 20, food: 50, other: 0 },
      passengers: 4,
      includeDriver: false,
    });
    expect(result.expensesTotal).toBe(100);
    expect(result.total).toBe(220);
    expect(result.perPerson).toBe(55);
  });

  it('divide somente entre passageiros quando o motorista não paga', () => {
    const result = splitTripCost({ fuelCost: 120, expenses: EMPTY_EXPENSES, passengers: 3, includeDriver: false });
    expect(result.participants).toBe(3);
    expect(result.perPerson).toBe(40);
  });

  it('sem participantes não há valor individual', () => {
    const result = splitTripCost({ fuelCost: 120, expenses: EMPTY_EXPENSES, passengers: 0, includeDriver: false });
    expect(result.perPerson).toBeNull();
  });

  it('valida passageiros e despesas', () => {
    expect(() => countParticipants(-1, true)).toThrow();
    expect(() => countParticipants(1.5, true)).toThrow();
    expect(() => splitTripCost({ fuelCost: 10, expenses: { ...EMPTY_EXPENSES, tolls: -5 }, passengers: 1, includeDriver: true })).toThrow();
  });
});
