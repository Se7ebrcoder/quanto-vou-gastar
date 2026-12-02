import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { FuelPriceRecord } from '@/modules/fuel/types/fuel.types';
import type { Vehicle } from '@/modules/vehicles/types/vehicle.types';
import type { TripRecord } from '@/modules/trip-history/types/trip-history.types';
import type { StationPriceReport } from '@/modules/gas-stations/types/gas-stations.types';

export const DB_NAME = 'quanto-vou-gastar';
export const DB_VERSION = 1;

/** Esquema local (IndexedDB). Toda alteração deve incrementar DB_VERSION e adicionar uma migração. */
export interface AppDB extends DBSchema {
  vehicles: { key: string; value: Vehicle; indexes: { createdAt: string } };
  fuelPrices: { key: string; value: FuelPriceRecord };
  trips: { key: string; value: TripRecord; indexes: { createdAt: string } };
  stationPrices: { key: string; value: StationPriceReport; indexes: { stationId: string } };
  settings: { key: string; value: unknown };
}

/**
 * Migrações incrementais: cada função leva o banco da versão (índice) para a seguinte.
 * Nunca remover/alterar migrações já publicadas — isso preserva os dados do usuário entre atualizações.
 */
const migrations: Array<(db: IDBPDatabase<AppDB>) => void> = [
  (db) => {
    db.createObjectStore('vehicles', { keyPath: 'id' }).createIndex('createdAt', 'createdAt');
    db.createObjectStore('fuelPrices', { keyPath: 'fuelType' });
    db.createObjectStore('trips', { keyPath: 'id' }).createIndex('createdAt', 'createdAt');
    db.createObjectStore('stationPrices', { keyPath: 'id' }).createIndex('stationId', 'stationId');
    db.createObjectStore('settings');
  },
];

let dbPromise: Promise<IDBPDatabase<AppDB>> | null = null;

export function getDatabase(): Promise<IDBPDatabase<AppDB>> {
  if (!dbPromise) {
    dbPromise = openDB<AppDB>(DB_NAME, DB_VERSION, {
      upgrade(db, oldVersion) {
        for (let version = oldVersion; version < migrations.length; version++) {
          migrations[version]?.(db);
        }
      },
      blocking() {
        // Outra aba abriu uma versão mais nova: fecha para não bloquear a migração.
        void dbPromise?.then((db) => db.close());
        dbPromise = null;
      },
    });
  }
  return dbPromise;
}

/** Usado nos testes para reiniciar a conexão. */
export function resetDatabaseConnection(): void {
  dbPromise = null;
}

/** Solicita ao navegador armazenamento persistente (reduz o risco de limpeza automática). */
export async function requestPersistentStorage(): Promise<void> {
  try {
    if (navigator.storage?.persist && !(await navigator.storage.persisted())) {
      await navigator.storage.persist();
    }
  } catch {
    // Não suportado: os dados continuam salvos normalmente.
  }
}
