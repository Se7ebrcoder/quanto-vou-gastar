import { beforeEach, describe, expect, it } from 'vitest';
import { IDBFactory } from 'fake-indexeddb';
import { openDB } from 'idb';
import { DB_NAME, getDatabase, resetDatabaseConnection } from '@/services/database';
import { buildTripEstimate } from '@/modules/trip-calculator/services/trip-calculator.service';
import { initialTripDraft, type TripDraft } from '@/modules/trip-calculator/store/trip-draft.store';
import { computeHistoryStats } from '../calculations/history-stats';
import { createTripRecord, tripRecordToDraft } from '../services/trip-history.service';
import { tripsRepository } from '../services/trips.repository';
import type { TripRecord } from '../types/trip-history.types';

const draft: TripDraft = {
  ...initialTripDraft,
  origin: { location: { lat: 1, lng: 1 }, label: 'Origem', source: 'map' },
  destination: { location: { lat: 2, lng: 2 }, label: 'Destino', source: 'map' },
  mode: 'outbound',
  kmPerLiter: 12,
  pricePerLiter: 6,
  routes: {
    outbound: {
      direction: 'outbound',
      calculatedAt: '',
      routes: [{ index: 0, distanceMeters: 120_000, durationSeconds: 5000, encodedPolyline: 'x', labels: [], warnings: [] }],
    },
    return: null,
  },
};

function makeRecord(date: string, from: TripDraft = draft) {
  const result = buildTripEstimate(from);
  if (result.status !== 'ready') throw new Error('estimate');
  return createTripRecord({ draft: from, estimate: result.estimate, now: new Date(date) });
}

beforeEach(() => {
  globalThis.indexedDB = new IDBFactory();
  resetDatabaseConnection();
});

describe('histórico de viagens', () => {
  it('cria registro com totais arredondados', () => {
    const record = makeRecord('2026-03-01T10:00:00Z');
    expect(record.totals).toMatchObject({ distanceKm: 120, liters: 10, total: 60 });
    expect(record).toMatchObject({ kmPerLiter: 12, pricePerLiter: 6 });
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

  it('refaz a viagem com as rotas, o consumo e o preço salvos, sem precisar de rede', () => {
    const restored = tripRecordToDraft(makeRecord('2026-03-01T10:00:00Z'));
    expect(restored.routes?.outbound?.routes[0]?.distanceMeters).toBe(120_000);
    expect(restored).toMatchObject({ kmPerLiter: 12, pricePerLiter: 6 });
  });

  it('calcula estatísticas', () => {
    const stats = computeHistoryStats([makeRecord('2026-01-01'), makeRecord('2026-01-02')]);
    expect(stats).toMatchObject({ count: 2, totalCost: 120, totalDistanceKm: 240, averageCost: 60, averageCostPerKm: 0.5 });
  });
});

describe('histórico com paradas', () => {
  it('guarda e restaura as paradas', () => {
    const stop = { location: { lat: 1.5, lng: 1.5 }, label: 'Parada', source: 'map' as const };
    const record = makeRecord('2026-01-01', { ...draft, stops: [stop], returnViaStops: true });
    expect(record.stops).toEqual([stop]);
    const restored = tripRecordToDraft(record);
    expect(restored.stops).toEqual([stop]);
    expect(restored.returnViaStops).toBe(true);
  });

  it('registros antigos (sem paradas) continuam funcionando', () => {
    const old = makeRecord('2026-01-01');
    delete old.stops;
    delete old.returnViaStops;
    expect(tripRecordToDraft(old).stops).toEqual([]);
  });

  it('registros antigos com rota alternativa escolhida reabrem com aquela rota', () => {
    const outbound = draft.routes.outbound!;
    const old: TripRecord = {
      ...makeRecord('2026-01-01'),
      selectedRoute: { outbound: 1, return: 0 },
      routes: { outbound: { ...outbound, routes: [outbound.routes[0]!, { ...outbound.routes[0]!, index: 1, distanceMeters: 130_000 }] }, return: null },
    };
    expect(tripRecordToDraft(old).routes?.outbound?.routes.map((r) => r.distanceMeters)).toEqual([130_000]);
  });
});

describe('atualização do banco local', () => {
  it('v1 → v2 remove veículos e preços, mas mantém as viagens salvas', async () => {
    const trip = makeRecord('2026-01-01');
    const v1 = await openDB(DB_NAME, 1, {
      upgrade(db) {
        db.createObjectStore('vehicles', { keyPath: 'id' });
        db.createObjectStore('fuelPrices', { keyPath: 'fuelType' });
        db.createObjectStore('trips', { keyPath: 'id' }).createIndex('createdAt', 'createdAt');
        db.createObjectStore('stationPrices', { keyPath: 'id' });
        db.createObjectStore('settings');
      },
    });
    await v1.put('trips', trip);
    await v1.put('vehicles', { id: 'v' });
    v1.close();

    const db = await getDatabase();
    expect([...db.objectStoreNames].sort()).toEqual(['settings', 'trips']);
    expect(await tripsRepository.get(trip.id)).toEqual(trip);
  });
});
