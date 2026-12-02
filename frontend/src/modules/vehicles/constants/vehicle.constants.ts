import type { ConsumptionProfile, VehicleKind } from '../types/vehicle.types';

export const VEHICLE_KIND_LABELS: Record<VehicleKind, string> = {
  carro: 'Carro',
  moto: 'Moto',
  outro: 'Outro',
};

export const CONSUMPTION_PROFILE_LABELS: Record<ConsumptionProfile, string> = {
  city: 'Cidade',
  highway: 'Estrada',
  average: 'Média geral',
  custom: 'Personalizado',
};

export const MAX_KM_PER_LITER = 100;
export const DEFAULT_VEHICLE_SETTING_KEY = 'defaultVehicleId';
