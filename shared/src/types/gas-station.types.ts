import type { LatLng } from './geo.types';

/** Tipos de combustível retornados pelo Google Places (subconjunto relevante). */
export type GoogleFuelType =
  | 'DIESEL'
  | 'DIESEL_PLUS'
  | 'REGULAR_UNLEADED'
  | 'MIDGRADE'
  | 'PREMIUM'
  | 'SP91'
  | 'SP91_E10'
  | 'SP92'
  | 'SP95'
  | 'SP95_E10'
  | 'SP98'
  | 'SP99'
  | 'SP100'
  | 'LPG'
  | 'E80'
  | 'E85'
  | 'E100'
  | 'METHANE'
  | 'BIO_DIESEL'
  | 'TRUCK_DIESEL'
  | string;

/** Preço publicado pelo Google Places, com a data da última atualização. */
export interface StationFuelPrice {
  type: GoogleFuelType;
  currencyCode: string;
  price: number;
  /** Data da última atualização informada pela fonte (ISO 8601). */
  updatedAt: string;
}

export interface GasStation {
  id: string;
  name: string;
  address?: string;
  location: LatLng;
  googleMapsUri?: string;
  rating?: number;
  userRatingCount?: number;
  openNow?: boolean;
  /** Preços publicados pela fonte externa; vazio quando indisponível. */
  fuelPrices: StationFuelPrice[];
}

export type GasStationScope = 'route' | 'origin' | 'destination' | 'point';

export interface GasStationSearchResponse {
  stations: GasStation[];
  /** Fonte dos dados, para exibição ao usuário. */
  source: 'google-places';
  fetchedAt: string;
}
