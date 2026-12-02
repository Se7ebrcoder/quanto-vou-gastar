import type { GoogleFuelType } from '@qvg/shared';
import type { StationFuelFilter, StationScope } from '../types/gas-stations.types';

export const STATION_SCOPE_LABELS: Record<StationScope, string> = {
  route: 'No trajeto',
  origin: 'Na origem',
  destination: 'No destino',
  me: 'Perto de mim',
};

export const STATION_FUEL_FILTER_LABELS: Record<StationFuelFilter, string> = {
  all: 'Todos',
  gasolina: 'Gasolina',
  etanol: 'Etanol',
  diesel: 'Diesel',
};

/** Agrupa os tipos de combustível do Google Places nos filtros da aplicação. */
export const GOOGLE_FUEL_GROUPS: Record<Exclude<StationFuelFilter, 'all'>, GoogleFuelType[]> = {
  gasolina: ['REGULAR_UNLEADED', 'MIDGRADE', 'PREMIUM', 'SP91', 'SP91_E10', 'SP92', 'SP95', 'SP95_E10', 'SP98', 'SP99', 'SP100'],
  etanol: ['E100', 'E85', 'E80'],
  diesel: ['DIESEL', 'DIESEL_PLUS', 'TRUCK_DIESEL', 'BIO_DIESEL'],
};

export const GOOGLE_FUEL_LABELS: Record<string, string> = {
  REGULAR_UNLEADED: 'Gasolina comum',
  MIDGRADE: 'Gasolina intermediária',
  PREMIUM: 'Gasolina premium',
  DIESEL: 'Diesel',
  DIESEL_PLUS: 'Diesel aditivado',
  TRUCK_DIESEL: 'Diesel (caminhões)',
  BIO_DIESEL: 'Biodiesel',
  E100: 'Etanol',
  E85: 'Etanol E85',
  E80: 'Etanol E80',
  LPG: 'GLP',
  METHANE: 'GNV',
};

export const NEARBY_RADIUS_METERS = 5000;
