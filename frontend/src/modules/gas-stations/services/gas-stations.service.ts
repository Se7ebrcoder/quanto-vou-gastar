import type { GasStationSearchResponse, LatLng } from '@qvg/shared';
import { apiRequest } from '@/services/api-client';

/** Postos ao longo do traçado (Google Places API — Search Along Route, via backend). */
export function searchStationsNearRoute(encodedPolyline: string, signal?: AbortSignal) {
  return apiRequest<GasStationSearchResponse>('/gas-stations/near-route', {
    method: 'POST',
    body: { encodedPolyline },
    signal,
  });
}

/** Postos em um raio ao redor de um ponto (Google Places API — Nearby Search, via backend). */
export function searchStationsNearPoint(center: LatLng, radiusMeters: number, signal?: AbortSignal) {
  return apiRequest<GasStationSearchResponse>('/gas-stations/search', {
    method: 'POST',
    body: { center, radiusMeters },
    signal,
  });
}
