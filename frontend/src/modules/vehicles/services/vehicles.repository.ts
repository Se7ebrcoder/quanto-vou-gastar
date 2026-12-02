import { getDatabase } from '@/services/database';
import type { Vehicle } from '../types/vehicle.types';

export const vehiclesRepository = {
  async list(): Promise<Vehicle[]> {
    const db = await getDatabase();
    return db.getAllFromIndex('vehicles', 'createdAt');
  },
  async save(vehicle: Vehicle): Promise<void> {
    const db = await getDatabase();
    await db.put('vehicles', vehicle);
  },
  async remove(id: string): Promise<void> {
    const db = await getDatabase();
    await db.delete('vehicles', id);
  },
};
