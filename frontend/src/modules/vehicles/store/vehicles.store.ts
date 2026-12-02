import { create } from 'zustand';
import { settingsRepository } from '@/services/settings.repository';
import { DEFAULT_VEHICLE_SETTING_KEY } from '../constants/vehicle.constants';
import { vehiclesRepository } from '../services/vehicles.repository';
import type { Vehicle } from '../types/vehicle.types';

interface VehiclesState {
  vehicles: Vehicle[];
  defaultVehicleId: string | null;
  loaded: boolean;
  load: () => Promise<void>;
  save: (vehicle: Vehicle) => Promise<void>;
  remove: (id: string) => Promise<void>;
  setDefault: (id: string | null) => Promise<void>;
}

export const useVehiclesStore = create<VehiclesState>((set, get) => ({
  vehicles: [],
  defaultVehicleId: null,
  loaded: false,
  load: async () => {
    const [vehicles, defaultVehicleId] = await Promise.all([
      vehiclesRepository.list(),
      settingsRepository.get<string>(DEFAULT_VEHICLE_SETTING_KEY),
    ]);
    set({ vehicles, defaultVehicleId: defaultVehicleId ?? null, loaded: true });
  },
  save: async (vehicle) => {
    await vehiclesRepository.save(vehicle);
    const isFirst = get().vehicles.length === 0;
    set((state) => {
      const exists = state.vehicles.some((v) => v.id === vehicle.id);
      return { vehicles: exists ? state.vehicles.map((v) => (v.id === vehicle.id ? vehicle : v)) : [...state.vehicles, vehicle] };
    });
    // O primeiro veículo cadastrado vira o padrão automaticamente.
    if (isFirst && !get().defaultVehicleId) await get().setDefault(vehicle.id);
  },
  remove: async (id) => {
    await vehiclesRepository.remove(id);
    set((state) => ({ vehicles: state.vehicles.filter((v) => v.id !== id) }));
    if (get().defaultVehicleId === id) await get().setDefault(null);
  },
  setDefault: async (id) => {
    if (id) await settingsRepository.set(DEFAULT_VEHICLE_SETTING_KEY, id);
    else await settingsRepository.remove(DEFAULT_VEHICLE_SETTING_KEY);
    set({ defaultVehicleId: id });
  },
}));

export function findVehicle(vehicles: Vehicle[], id: string | null | undefined): Vehicle | null {
  return vehicles.find((v) => v.id === id) ?? null;
}
