import type { GeoPoint, GeocodeResponse, LatLng } from '@qvg/shared';
import { apiRequest } from '@/services/api-client';

export function formatCoordinates(location: LatLng): string {
  return `${location.lat.toFixed(5)}, ${location.lng.toFixed(5)}`;
}

/** Endereço → coordenadas (Google Geocoding API via backend). */
export async function geocodeAddress(address: string, signal?: AbortSignal) {
  const data = await apiRequest<GeocodeResponse>('/maps/geocode', { query: { address }, signal });
  return data.results;
}

/**
 * Coordenadas → ponto com endereço. Se o serviço estiver indisponível,
 * mantém o ponto com as coordenadas como rótulo (o ponto continua válido para a rota).
 */
export async function pointFromCoordinates(location: LatLng, source: GeoPoint['source']): Promise<GeoPoint> {
  try {
    const data = await apiRequest<GeocodeResponse>('/maps/geocode', { query: { lat: location.lat, lng: location.lng } });
    const first = data.results[0];
    if (first) return { location, label: first.formattedAddress, address: first.formattedAddress, placeId: first.placeId, source };
  } catch {
    // Sem geocodificação reversa: segue com as coordenadas.
  }
  return { location, label: source === 'gps' ? 'Minha localização' : `Ponto no mapa (${formatCoordinates(location)})`, source };
}
