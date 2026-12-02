import { getDatabase } from '@/services/database';
import type { TripRecord } from '../types/trip-history.types';

export const tripsRepository = {
  /** Lista do mais recente para o mais antigo. */
  async list(): Promise<TripRecord[]> {
    const db = await getDatabase();
    return (await db.getAllFromIndex('trips', 'createdAt')).reverse();
  },
  async get(id: string): Promise<TripRecord | undefined> {
    const db = await getDatabase();
    return db.get('trips', id);
  },
  async save(record: TripRecord): Promise<void> {
    const db = await getDatabase();
    await db.put('trips', record);
  },
  async remove(id: string): Promise<void> {
    const db = await getDatabase();
    await db.delete('trips', id);
  },
};
