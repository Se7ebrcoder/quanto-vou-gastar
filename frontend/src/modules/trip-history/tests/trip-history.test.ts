import { beforeEach, describe, expect, it } from 'vitest';
import { IDBFactory } from 'fake-indexeddb';
import { resetDatabaseConnection } from '@/services/database';
import { buildTripEstimate } from '@/modules/trip-calculator/services/trip-calculator.service';
import { initialTripDraft, type TripDraft } from '@/modules/trip-calculator/store/trip-draft.store';
import { computeHistoryStats } from '../calculations/history-stats';
import { createTripRecord, tripRecordToDraft } from '../services/trip-history.service';
import { tripsRepository } from '../services/trips.repository';

const draft: TripDraft = {
  ...initialTripDraft,
  origin: { location: { lat: 1, lng: 1 }, label: 'Origem', source: 'map' },
  destination: { location: { lat: 2, lng: 2 }, label: 'Destino', source: 'map' },
  mode: 'outbound',
  consumptionProfile: 'custom',
  customKmPerLiter: 12,
  passengers: 3,
  routes: {
    outbound: {
      direction: 'outbound',
      calculatedAt: '',
      routes: [{ index: 0, distanceMeters: 120_000, durationSeconds: 5000, encodedPolyline: 'x', labels: [], warnings: [] }],
    },
    return: null,
  },
};

function makeRecord(date: string) {
  const result = buildTripEstimate({ draft, vehicle: null, pricePerLiter: 6 });
  if (result.status !== 'ready') throw new Error('estimate');
  return createTripRecord({ draft, estimate: result.estimate, vehicle: null, now: new Date(date) });
}

beforeEach(() => {
  globalThis.indexedDB = new IDBFactory();
  resetDatabaseConnection();
});

describe('histórico de viagens', () => {
  it('cria registro com totais arredondados', () => {
    const record = makeRecord('2026-03-01T10:00:00Z');
    expect(record.totals).toMatchObject({ distanceKm: 120, liters: 10, fuelCost: 60, total: 60, perPerson: 15 });
    expect(record.participants).toBe(4);
  });

  it('persiste, lista do mais recente ao mais antigo e exclui (IndexedDB)', async () => {
    const older = makeRecord('2026-01-01T00:00:00Z');
    const newer = makeRecord('2026-02-01T00:00:00Z');
    await tripsRepository.save(older);
    await tripsRepository.save(newer);
    expect((await tripsRepository.list()).map((t) => t.id)).toEqual([newer.id, older.id]);
    await tripsRepository.remove(older.id);
    expect(await tripsRepository.list()).toHaveLength(1);
    expect(await tripsRepository.get(newer.id)).toEqual(newer);
  });

  it('refaz a simulação com as rotas salvas, sem precisar de rede', () => {
    const record = makeRecord('2026-03-01T10:00:00Z');
    const restored = tripRecordToDraft(record, []);
    expect(restored.routes?.outbound?.routes[0]?.distanceMeters).toBe(120_000);
    expect(restored.consumptionProfile).toBe('custom');
    expect(restored.customKmPerLiter).toBe(12);
  });

  it('calcula estatísticas', () => {
    const stats = computeHistoryStats([makeRecord('2026-01-01'), makeRecord('2026-01-02')]);
    expect(stats).toMatchObject({ count: 2, totalCost: 120, totalDistanceKm: 240, averageCost: 60, averageCostPerKm: 0.5 });
  });
});

describe('histórico com paradas', () => {
  it('guarda e restaura as paradas', () => {
    const stop = { location: { lat: 1.5, lng: 1.5 }, label: 'Parada', source: 'map' as const };
    const withStop: TripDraft = { ...draft, stops: [stop], returnViaStops: true };
    const result = buildTripEstimate({ draft: withStop, vehicle: null, pricePerLiter: 6 });
    if (result.status !== 'ready') throw new Error('estimate');
    const record = createTripRecord({ draft: withStop, estimate: result.estimate, vehicle: null });
    expect(record.stops).toEqual([stop]);
    const restored = tripRecordToDraft(record, []);
    expect(restored.stops).toEqual([stop]);
    expect(restored.returnViaStops).toBe(true);
  });

  it('registros antigos (sem paradas) continuam funcionando', () => {
    const old = makeRecord('2026-01-01');
    delete old.stops;
    delete old.returnViaStops;
    expect(tripRecordToDraft(old, []).stops).toEqual([]);
  });
});
