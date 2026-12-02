import { getDatabase } from '@/services/database';
import type { FuelType } from '@/modules/fuel/types/fuel.types';
import { pricePerLiterSchema } from '@/modules/fuel/validators/fuel.validator';
import type { StationPriceReport } from '../types/gas-stations.types';

export const stationPricesRepository = {
  async listAll(): Promise<StationPriceReport[]> {
    const db = await getDatabase();
    return db.getAll('stationPrices');
  },
  async save(params: { stationId: string; stationName: string; fuelType: FuelType; price: number }): Promise<StationPriceReport> {
    const report: StationPriceReport = {
      id: `${params.stationId}:${params.fuelType}`,
      stationId: params.stationId,
      stationName: params.stationName,
      fuelType: params.fuelType,
      price: pricePerLiterSchema.parse(params.price),
      informedAt: new Date().toISOString(),
    };
    const db = await getDatabase();
    await db.put('stationPrices', report);
    return report;
  },
  async remove(id: string): Promise<void> {
    const db = await getDatabase();
    await db.delete('stationPrices', id);
  },
};
