import { describe, expect, it } from 'vitest';
import { roundMoney } from '@/utils/format';
import { litersNeeded } from '../calculations/fuel-consumption';
import { calculateTripCost, fuelCost } from '../calculations/trip-cost';

describe('litersNeeded', () => {
  it('distância ÷ consumo', () => {
    expect(litersNeeded(120, 12)).toBe(10);
  });
  it('rejeita consumo zero ou negativo', () => {
    expect(() => litersNeeded(100, 0)).toThrow(/maior que zero/);
    expect(() => litersNeeded(100, -1)).toThrow();
  });
  it('rejeita distância negativa', () => {
    expect(() => litersNeeded(-1, 10)).toThrow();
  });
});

describe('fuelCost', () => {
  it('litros × preço', () => {
    expect(fuelCost(10, 6)).toBe(60);
  });
  it('rejeita preço negativo', () => {
    expect(() => fuelCost(10, -6)).toThrow();
  });
});

describe('calculateTripCost', () => {
  it('exemplo da especificação: 120 km, 12 km/l, R$ 6,00 → 10 L e R$ 60,00', () => {
    const result = calculateTripCost({
      legs: [{ direction: 'outbound', distanceMeters: 120_000, durationSeconds: 5400 }],
      kmPerLiter: 12,
      pricePerLiter: 6,
    });
    expect(result.totalLiters).toBe(10);
    expect(result.fuelCost).toBe(60);
  });

  it('ida e volta: 240 km, 20 L, R$ 120,00', () => {
    const result = calculateTripCost({
      legs: [
        { direction: 'outbound', distanceMeters: 120_000, durationSeconds: 5400 },
        { direction: 'return', distanceMeters: 120_000, durationSeconds: 5600 },
      ],
      kmPerLiter: 12,
      pricePerLiter: 6,
    });
    expect(result.totalDistanceKm).toBe(240);
    expect(result.totalLiters).toBe(20);
    expect(result.fuelCost).toBe(120);
    expect(result.totalDurationSeconds).toBe(11_000);
  });

  it('calcula trechos com distâncias diferentes separadamente', () => {
    const result = calculateTripCost({
      legs: [
        { direction: 'outbound', distanceMeters: 100_000, durationSeconds: 1 },
        { direction: 'return', distanceMeters: 130_000, durationSeconds: 1 },
      ],
      kmPerLiter: 10,
      pricePerLiter: 5,
    });
    expect(result.legs.map((l) => l.cost)).toEqual([50, 65]);
    expect(result.fuelCost).toBe(115);
  });

  it('mantém precisão interna e arredonda só na apresentação', () => {
    const result = calculateTripCost({
      legs: [{ direction: 'outbound', distanceMeters: 33_333, durationSeconds: 1 }],
      kmPerLiter: 11.7,
      pricePerLiter: 6.29,
    });
    expect(result.fuelCost).toBeCloseTo((33.333 / 11.7) * 6.29, 10);
    expect(roundMoney(result.fuelCost)).toBe(17.92);
  });

  it('valida entradas', () => {
    const legs = [{ direction: 'outbound' as const, distanceMeters: 1000, durationSeconds: 1 }];
    expect(() => calculateTripCost({ legs: [], kmPerLiter: 10, pricePerLiter: 5 })).toThrow();
    expect(() => calculateTripCost({ legs, kmPerLiter: 0, pricePerLiter: 5 })).toThrow();
    expect(() => calculateTripCost({ legs, kmPerLiter: 10, pricePerLiter: -1 })).toThrow();
    expect(() => calculateTripCost({ legs: [{ ...legs[0]!, distanceMeters: 0 }], kmPerLiter: 10, pricePerLiter: 5 })).toThrow();
  });
});
