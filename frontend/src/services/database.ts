import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { TripRecord } from '@/modules/trip-history/types/trip-history.types';

export const DB_NAME = 'quanto-vou-gastar';
export const DB_VERSION = 2;

/** Esquema local (IndexedDB). Toda alteração deve incrementar DB_VERSION e adicionar uma migração. */
export interface AppDB extends DBSchema {
  trips: { key: string; value: TripRecord; indexes: { createdAt: string } };
  settings: { key: string; value: unknown };
}

/** Tabelas da versão 1 que deixaram de existir (veículos, preços por combustível e preços de postos). */
const REMOVED_STORES = ['vehicles', 'fuelPrices', 'stationPrices'] as const;

/**
 * Migrações incrementais: cada função leva o banco da versão (índice) para a seguinte.
 * Nunca remover/alterar migrações já publicadas — isso preserva os dados do usuário entre atualizações.
 */
const migrations: Array<(db: IDBPDatabase<AppDB>) => void> = [
  // v0 → v1: esquema inicial (as tabelas removidas na v2 são criadas só para manter a sequência).
  (db) => {
    const raw = db as unknown as IDBDatabase;
    raw.createObjectStore('vehicles', { keyPath: 'id' }).createIndex('createdAt', 'createdAt');
    raw.createObjectStore('fuelPrices', { keyPath: 'fuelType' });
    db.createObjectStore('trips', { keyPath: 'id' }).createIndex('createdAt', 'createdAt');
    raw.createObjectStore('stationPrices', { keyPath: 'id' }).createIndex('stationId', 'stationId');
    db.createObjectStore('settings');
  },
  // v1 → v2: app simplificado (consumo e preço informados na própria viagem). As viagens salvas ficam.
  (db) => {
    const raw = db as unknown as IDBDatabase;
    for (const name of REMOVED_STORES) {
      if (raw.objectStoreNames.contains(name)) raw.deleteObjectStore(name);
    }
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
