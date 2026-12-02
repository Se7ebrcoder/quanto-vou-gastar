import type { GasStation, LatLng } from '@qvg/shared';
import { distanceToPathMeters, haversineMeters } from '@/modules/routes/utils/polyline';
import { GOOGLE_FUEL_GROUPS } from '../constants/gas-stations.constants';
import type { StationFuelFilter, StationWithDistance } from '../types/gas-stations.types';

/** true/false se a fonte informa os combustíveis do posto; null se não há informação. */
export function stationOffersFuel(station: GasStation, filter: StationFuelFilter): boolean | null {
  if (filter === 'all') return true;
  if (station.fuelPrices.length === 0) return null;
  const types = GOOGLE_FUEL_GROUPS[filter];
  return station.fuelPrices.some((p) => types.includes(p.type));
}

/**
 * Anota a distância aproximada de cada posto até a referência (traçado ou ponto),
 * aplica o filtro de combustível e ordena do mais próximo ao mais distante.
 * Postos sem informação de combustível são mantidos apenas quando includeUnknown=true.
 */
export function prepareStations(params: {
  stations: GasStation[];
  reference: { path: LatLng[] } | { point: LatLng } | null;
  filter: StationFuelFilter;
  includeUnknown: boolean;
}): StationWithDistance[] {
  const { stations, reference, filter, includeUnknown } = params;
  return stations
    .map((station) => {
      let distanceMeters: number | null = null;
      if (reference && 'path' in reference) distanceMeters = distanceToPathMeters(station.location, reference.path);
      if (reference && 'point' in reference) distanceMeters = haversineMeters(station.location, reference.point);
      return { ...station, distanceMeters, offersFilteredFuel: stationOffersFuel(station, filter) };
    })
    .filter((s) => s.offersFilteredFuel === true || (s.offersFilteredFuel === null && includeUnknown))
    .sort((a, b) => (a.distanceMeters ?? Infinity) - (b.distanceMeters ?? Infinity));
}

export function googleMapsUrl(station: GasStation): string {
  if (station.googleMapsUri) return station.googleMapsUri;
  const query = encodeURIComponent(`${station.location.lat},${station.location.lng}`);
  return `https://www.google.com/maps/search/?api=1&query=${query}&query_place_id=${encodeURIComponent(station.id)}`;
}
