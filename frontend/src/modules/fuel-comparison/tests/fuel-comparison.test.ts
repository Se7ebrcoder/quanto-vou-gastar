import { describe, expect, it } from 'vitest';
import { breakEvenRatio, compareFuels, priceRatio } from '../calculations/fuel-comparison';

describe('compareFuels', () => {
  it('exemplo: gasolina 12 km/l a R$ 6,00 vs etanol 8 km/l a R$ 4,20 em 240 km', () => {
    const result = compareFuels(240, [
      { fuelType: 'gasolina_comum', kmPerLiter: 12, pricePerLiter: 6 },
      { fuelType: 'etanol', kmPerLiter: 8, pricePerLiter: 4.2 },
    ]);
    // Gasolina: 20 L × 6,00 = 120,00 · Etanol: 30 L × 4,20 = 126,00
    expect(result.cheapest.fuelType).toBe('gasolina_comum');
    expect(result.cheapest.cost).toBe(120);
    expect(result.mostExpensive.cost).toBeCloseTo(126, 10);
    expect(result.maxSavings).toBeCloseTo(6, 10);
    expect(result.maxSavingsPercent).toBeCloseTo((6 / 126) * 100, 10);
    expect(result.options[1]!.differenceFromCheapest).toBeCloseTo(6, 10);
  });

  it('usa o consumo real e não a regra dos 70%', () => {
    // Preço do etanol = 72% da gasolina (pela regra, gasolina "compensaria"),
    // mas este veículo rende 76% com etanol → etanol é mais barato de fato.
    const result = compareFuels(100, [
      { fuelType: 'gasolina_comum', kmPerLiter: 12.5, pricePerLiter: 6 },
      { fuelType: 'etanol', kmPerLiter: 9.5, pricePerLiter: 4.32 },
    ]);
    expect(priceRatio(4.32, 6)).toBeCloseTo(72, 5);
    expect(breakEvenRatio(9.5, 12.5)).toBeCloseTo(76, 5);
    expect(result.cheapest.fuelType).toBe('etanol');
  });

  it('marca empate como mais barato em ambos', () => {
    const result = compareFuels(100, [
      { fuelType: 'gasolina_comum', kmPerLiter: 10, pricePerLiter: 6 },
      { fuelType: 'diesel', kmPerLiter: 10, pricePerLiter: 6 },
    ]);
    expect(result.options.every((o) => o.isCheapest)).toBe(true);
    expect(result.maxSavings).toBe(0);
  });

  it('valida entradas', () => {
    expect(() => compareFuels(0, [])).toThrow();
    expect(() => compareFuels(10, [{ fuelType: 'etanol', kmPerLiter: 8, pricePerLiter: 4 }])).toThrow(/dois/);
    expect(() =>
      compareFuels(10, [
        { fuelType: 'etanol', kmPerLiter: 0, pricePerLiter: 4 },
        { fuelType: 'diesel', kmPerLiter: 8, pricePerLiter: 4 },
      ]),
    ).toThrow();
  });
});
