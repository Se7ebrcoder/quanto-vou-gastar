import type { LatLng } from './geo.types';

export interface GeocodeResult {
  location: LatLng;
  formattedAddress: string;
  placeId?: string;
}

export interface GeocodeResponse {
  results: GeocodeResult[];
}
