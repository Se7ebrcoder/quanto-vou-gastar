import { create } from 'zustand';
import { tripsRepository } from '../services/trips.repository';
import type { TripRecord } from '../types/trip-history.types';

interface TripHistoryState {
  trips: TripRecord[];
  loaded: boolean;
  load: () => Promise<void>;
  add: (record: TripRecord) => Promise<void>;
  remove: (id: string) => Promise<void>;
}

export const useTripHistoryStore = create<TripHistoryState>((set) => ({
  trips: [],
  loaded: false,
  load: async () => set({ trips: await tripsRepository.list(), loaded: true }),
  add: async (record) => {
    await tripsRepository.save(record);
    set((state) => ({ trips: [record, ...state.trips] }));
  },
  remove: async (id) => {
    await tripsRepository.remove(id);
    set((state) => ({ trips: state.trips.filter((t) => t.id !== id) }));
  },
}));
