import { describe, expect, it } from 'vitest';
import { getCompatibleFuels, resolveConsumption } from '../calculations/consumption';
import type { Vehicle } from '../types/vehicle.types';

const flex: Vehicle = {
  id: 'v1',
  name: 'Flex',
  kind: 'carro',
  consumption: {
    gasolina_comum: { city: 10, highway: 13.5 },
    etanol: { average: 8 },
  },
  createdAt: '2026-01-01',
  updatedAt: '2026-01-01',
};

describe('resolveConsumption', () => {
  it('usa o perfil solicitado quando existe', () => {
    expect(resolveConsumption({ vehicle: flex, fuelType: 'gasolina_comum', profile: 'highway', customKmPerLiter: null })).toEqual({
      ok: true,
      kmPerLiter: 13.5,
      profileUsed: 'highway',
      isFallback: false,
    });
  });

  it('usa a média geral como alternativa e sinaliza', () => {
    const result = resolveConsumption({ vehicle: flex, fuelType: 'etanol', profile: 'city', customKmPerLiter: null });
    expect(result).toEqual({ ok: true, kmPerLiter: 8, profileUsed: 'average', isFallback: true });
  });

  it('não assume rendimento igual entre gasolina e etanol', () => {
    const g = resolveConsumption({ vehicle: flex, fuelType: 'gasolina_comum', profile: 'average', customKmPerLiter: null });
    const e = resolveConsumption({ vehicle: flex, fuelType: 'etanol', profile: 'average', customKmPerLiter: null });
    expect(g.ok && e.ok && g.kmPerLiter !== e.kmPerLiter).toBe(true);
  });

  it('recusa combustível incompatível', () => {
    const result = resolveConsumption({ vehicle: flex, fuelType: 'diesel', profile: 'average', customKmPerLiter: null });
    expect(result.ok).toBe(false);
  });

  it('valida consumo personalizado', () => {
    expect(resolveConsumption({ vehicle: null, fuelType: null, profile: 'custom', customKmPerLiter: 0 }).ok).toBe(false);
    expect(resolveConsumption({ vehicle: null, fuelType: null, profile: 'custom', customKmPerLiter: -3 }).ok).toBe(false);
    expect(resolveConsumption({ vehicle: null, fuelType: null, profile: 'custom', customKmPerLiter: 11 })).toMatchObject({ ok: true, kmPerLiter: 11 });
  });

  it('exige veículo fora do modo personalizado', () => {
    expect(resolveConsumption({ vehicle: null, fuelType: 'etanol', profile: 'city', customKmPerLiter: null }).ok).toBe(false);
  });
});

describe('getCompatibleFuels', () => {
  it('lista apenas combustíveis com consumo', () => {
    expect(getCompatibleFuels(flex)).toEqual(['gasolina_comum', 'etanol']);
  });
});
