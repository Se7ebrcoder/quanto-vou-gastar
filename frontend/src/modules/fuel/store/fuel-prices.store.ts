import { create } from 'zustand';
import { fuelPricesRepository } from '../services/fuel-prices.repository';
import { applyPrice } from '../services/fuel-prices.service';
import type { FuelPriceRecord, FuelType } from '../types/fuel.types';

interface FuelPricesState {
  prices: Partial<Record<FuelType, FuelPriceRecord>>;
  loaded: boolean;
  load: () => Promise<void>;
  setPrice: (fuelType: FuelType, price: number, recordHistory?: boolean) => Promise<void>;
  clearPrice: (fuelType: FuelType) => Promise<void>;
}

export const useFuelPricesStore = create<FuelPricesState>((set, get) => ({
  prices: {},
  loaded: false,
  load: async () => {
    const records = await fuelPricesRepository.list();
    set({ prices: Object.fromEntries(records.map((r) => [r.fuelType, r])), loaded: true });
  },
  setPrice: async (fuelType, price, recordHistory = true) => {
    const record = applyPrice(get().prices[fuelType], fuelType, price, new Date(), recordHistory);
    await fuelPricesRepository.save(record);
    set((state) => ({ prices: { ...state.prices, [fuelType]: record } }));
  },
  clearPrice: async (fuelType) => {
    await fuelPricesRepository.remove(fuelType);
    set((state) => {
      const prices = { ...state.prices };
      delete prices[fuelType];
      return { prices };
    });
  },
}));
