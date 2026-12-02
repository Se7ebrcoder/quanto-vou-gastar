import { describe, expect, it } from 'vitest';
import type { RouteOption } from '@qvg/shared';
import { buildTripEstimate } from '../services/trip-calculator.service';
import { initialTripDraft, type TripDraft } from '../store/trip-draft.store';
import type { Vehicle } from '@/modules/vehicles/types/vehicle.types';

const route = (km: number, index = 0): RouteOption => ({
  index,
  distanceMeters: km * 1000,
  durationSeconds: km * 45,
  encodedPolyline: '_p~iF~ps|U',
  labels: [],
  warnings: [],
});

const vehicle: Vehicle = {
  id: 'v',
  name: 'Carro',
  kind: 'carro',
  consumption: { gasolina_comum: { highway: 12, city: 9 } },
  createdAt: '',
  updatedAt: '',
};

const baseDraft: TripDraft = {
  ...initialTripDraft,
  origin: { location: { lat: -23.5, lng: -46.6 }, label: 'A', source: 'search' },
  destination: { location: { lat: -22.9, lng: -47.0 }, label: 'B', source: 'search' },
  vehicleId: 'v',
  fuelType: 'gasolina_comum',
  consumptionProfile: 'highway',
  mode: 'round',
  routes: {
    outbound: { direction: 'outbound', routes: [route(120), route(130, 1)], calculatedAt: '' },
    return: { direction: 'return', routes: [route(125)], calculatedAt: '' },
  },
};

describe('buildTripEstimate', () => {
  it('calcula ida e volta com rotas distintas, despesas e divisão', () => {
    const result = buildTripEstimate({
      draft: { ...baseDraft, passengers: 3, includeDriver: true, expenses: { tolls: 20, parking: 0, food: 0, other: 0 } },
      vehicle,
      pricePerLiter: 6,
    });
    expect(result.status).toBe('ready');
    if (result.status !== 'ready') return;
    expect(result.estimate.cost.totalDistanceKm).toBe(245);
    expect(result.estimate.cost.legs.map((l) => l.cost)).toEqual([60, 62.5]);
    expect(result.estimate.split.total).toBe(142.5);
    expect(result.estimate.split.perPerson).toBeCloseTo(35.625, 10);
  });

  it('respeita a rota alternativa selecionada', () => {
    const result = buildTripEstimate({
      draft: { ...baseDraft, mode: 'outbound', selectedRoute: { outbound: 1, return: 0 } },
      vehicle,
      pricePerLiter: 6,
    });
    expect(result.status === 'ready' && result.estimate.cost.totalDistanceKm).toBe(130);
  });

  it('somente volta usa apenas o trecho de volta', () => {
    const result = buildTripEstimate({ draft: { ...baseDraft, mode: 'return' }, vehicle, pricePerLiter: 6 });
    expect(result.status === 'ready' && result.estimate.legs.map((l) => l.direction)).toEqual(['return']);
  });

  it('lista pendências quando faltam dados', () => {
    const result = buildTripEstimate({
      draft: { ...initialTripDraft, consumptionProfile: 'custom', customKmPerLiter: 0 },
      vehicle: null,
      pricePerLiter: null,
    });
    expect(result.status).toBe('incomplete');
    if (result.status !== 'incomplete') return;
    expect(result.issues).toEqual(
      expect.arrayContaining(['Defina a origem.', 'Defina o destino.', 'Informe o preço por litro.']),
    );
  });

  it('exige rota calculada (nunca usa linha reta)', () => {
    const result = buildTripEstimate({
      draft: { ...baseDraft, routes: { outbound: null, return: null } },
      vehicle,
      pricePerLiter: 6,
    });
    expect(result.status).toBe('incomplete');
  });
});

describe('buildTripEstimate com paradas', () => {
  const stopDraft: TripDraft = {
    ...baseDraft,
    stops: [{ location: { lat: -23.0, lng: -46.9 }, label: 'Parada', source: 'search' }],
    mode: 'round',
    routes: {
      outbound: {
        direction: 'outbound',
        calculatedAt: '',
        routes: [
          {
            ...route(150),
            segments: [
              { distanceMeters: 90_000, durationSeconds: 3600 },
              { distanceMeters: 60_000, durationSeconds: 2400 },
            ],
          },
        ],
      },
      return: { direction: 'return', calculatedAt: '', routes: [{ ...route(140), segments: [{ distanceMeters: 140_000, durationSeconds: 5000 }] }] },
    },
  };

  it('calcula custo de cada trecho entre paradas e a volta direta', () => {
    const result = buildTripEstimate({ draft: stopDraft, vehicle, pricePerLiter: 6 });
    expect(result.status).toBe('ready');
    if (result.status !== 'ready') return;
    const [ida, volta] = result.estimate.cost.legs;
    expect(ida!.segments!.map((s) => [s.from, s.to, s.cost])).toEqual([
      ['A', 'Parada', 45],
      ['Parada', 'B', 30],
    ]);
    expect(volta!.segments!.map((s) => [s.from, s.to, s.cost])).toEqual([['B', 'A', 70]]);
    expect(result.estimate.cost.totalDistanceKm).toBe(290);
  });

  it('exige que todas as paradas estejam preenchidas', () => {
    const result = buildTripEstimate({ draft: { ...stopDraft, stops: [null] }, vehicle, pricePerLiter: 6 });
    expect(result.status === 'incomplete' && result.issues).toContain('Preencha ou remova a parada 1.');
  });
});
