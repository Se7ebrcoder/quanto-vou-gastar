import { create } from 'zustand';
import type { FuelType } from '@/modules/fuel/types/fuel.types';
import { stationPricesRepository } from '../services/station-prices.repository';
import type { StationPriceReport } from '../types/gas-stations.types';

interface StationPricesState {
  reports: StationPriceReport[];
  load: () => Promise<void>;
  report: (params: { stationId: string; stationName: string; fuelType: FuelType; price: number }) => Promise<void>;
  remove: (id: string) => Promise<void>;
}

export const useStationPricesStore = create<StationPricesState>((set) => ({
  reports: [],
  load: async () => set({ reports: await stationPricesRepository.listAll() }),
  report: async (params) => {
    const saved = await stationPricesRepository.save(params);
    set((s) => ({ reports: [...s.reports.filter((r) => r.id !== saved.id), saved] }));
  },
  remove: async (id) => {
    await stationPricesRepository.remove(id);
    set((s) => ({ reports: s.reports.filter((r) => r.id !== id) }));
  },
}));
