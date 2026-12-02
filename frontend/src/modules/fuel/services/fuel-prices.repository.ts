import { getDatabase } from '@/services/database';
import type { FuelPriceRecord, FuelType } from '../types/fuel.types';

export const fuelPricesRepository = {
  async list(): Promise<FuelPriceRecord[]> {
    const db = await getDatabase();
    return db.getAll('fuelPrices');
  },
  async get(fuelType: FuelType): Promise<FuelPriceRecord | undefined> {
    const db = await getDatabase();
    return db.get('fuelPrices', fuelType);
  },
  async save(record: FuelPriceRecord): Promise<void> {
    const db = await getDatabase();
    await db.put('fuelPrices', record);
  },
  async remove(fuelType: FuelType): Promise<void> {
    const db = await getDatabase();
    await db.delete('fuelPrices', fuelType);
  },
};
