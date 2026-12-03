import { describe, expect, it } from 'vitest';
import type { RouteOption } from '@qvg/shared';
import { buildTripEstimate } from '../services/trip-calculator.service';
import { initialTripDraft, migrateDraftV1, type TripDraft } from '../store/trip-draft.store';

const route = (km: number, index = 0): RouteOption => ({
  index,
  distanceMeters: km * 1000,
  durationSeconds: km * 45,
  encodedPolyline: '_p~iF~ps|U',
  labels: [],
  warnings: [],
});

const baseDraft: TripDraft = {
  ...initialTripDraft,
  origin: { location: { lat: -23.5, lng: -46.6 }, label: 'A', source: 'search' },
  destination: { location: { lat: -22.9, lng: -47.0 }, label: 'B', source: 'search' },
  mode: 'round',
  kmPerLiter: 12,
  pricePerLiter: 6,
  routes: {
    outbound: { direction: 'outbound', routes: [route(120)], calculatedAt: '' },
    return: { direction: 'return', routes: [route(125)], calculatedAt: '' },
  },
};

describe('buildTripEstimate', () => {
  it('ida e volta com distâncias diferentes: 245 km ÷ 12 km/l × R$ 6', () => {
    const result = buildTripEstimate(baseDraft);
    expect(result.status).toBe('ready');
    if (result.status !== 'ready') return;
    expect(result.estimate.cost.totalDistanceKm).toBe(245);
    expect(result.estimate.cost.legs.map((l) => l.cost)).toEqual([60, 62.5]);
    expect(result.estimate.cost.fuelCost).toBe(122.5);
  });

  it('usa sempre a rota mais rápida (a primeira devolvida pelo Google)', () => {
    const draft: TripDraft = {
      ...baseDraft,
      mode: 'outbound',
      routes: { ...baseDraft.routes, outbound: { direction: 'outbound', routes: [route(120), route(100, 1)], calculatedAt: '' } },
    };
    const result = buildTripEstimate(draft);
    expect(result.status === 'ready' && result.estimate.cost.totalDistanceKm).toBe(120);
  });

  it('somente volta usa apenas o trecho de volta', () => {
    const result = buildTripEstimate({ ...baseDraft, mode: 'return' });
    expect(result.status === 'ready' && result.estimate.legs.map((l) => l.direction)).toEqual(['return']);
  });

  it('lista pendências quando faltam dados', () => {
    const result = buildTripEstimate({ ...initialTripDraft });
    expect(result.status).toBe('incomplete');
    if (result.status !== 'incomplete') return;
    expect(result.issues).toEqual([
      'Defina a origem.',
      'Defina o destino.',
      'Informe quantos km seu carro faz por litro.',
      'Informe o preço do litro.',
    ]);
  });

  it('rejeita consumo e preço fora da realidade', () => {
    const result = buildTripEstimate({ ...baseDraft, kmPerLiter: 0, pricePerLiter: 80 });
    expect(result.status === 'incomplete' && result.issues).toEqual([
      'O consumo deve ser maior que zero.',
      'Preço acima de R$ 50 por litro parece incorreto.',
    ]);
  });

  it('exige rota calculada (nunca usa linha reta)', () => {
    const result = buildTripEstimate({ ...baseDraft, routes: { outbound: null, return: null } });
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
    const result = buildTripEstimate(stopDraft);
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
    const result = buildTripEstimate({ ...stopDraft, stops: [null] });
    expect(result.status === 'incomplete' && result.issues).toContain('Preencha ou remova a parada 1.');
  });
});

describe('rascunho salvo pela versão anterior', () => {
  it('mantém pontos, a rota escolhida e o consumo personalizado', () => {
    const migrated = migrateDraftV1({
      origin: baseDraft.origin,
      destination: baseDraft.destination,
      mode: 'outbound',
      customKmPerLiter: 11,
      selectedRoute: { outbound: 1, return: 0 },
      routes: { outbound: { direction: 'outbound', routes: [route(120), route(130, 1)], calculatedAt: '' }, return: null },
    });
    expect(migrated.kmPerLiter).toBe(11);
    expect(migrated.pricePerLiter).toBeNull();
    expect(migrated.routes.outbound?.routes.map((r) => r.distanceMeters)).toEqual([130_000]);
    expect(migrated.origin?.label).toBe('A');
  });
});
