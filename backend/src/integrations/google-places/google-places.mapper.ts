import type { GasStation, StationFuelPrice } from '@qvg/shared';
import { parseGoogleMoney } from '../../shared/utils/http-client';
import type { GooglePlace } from './google-places.types';

/** Converte um local do Places API (New) em posto. Preços só entram se vierem com data de atualização. */
export function mapGooglePlace(place: GooglePlace): GasStation | null {
  const lat = place.location?.latitude;
  const lng = place.location?.longitude;
  if (!place.id || lat === undefined || lng === undefined) return null;

  const fuelPrices: StationFuelPrice[] = (place.fuelOptions?.fuelPrices ?? [])
    .filter((p) => p.type && p.price && p.updateTime)
    .map((p) => ({
      type: p.type as string,
      currencyCode: p.price?.currencyCode ?? 'BRL',
      price: parseGoogleMoney(p.price),
      updatedAt: p.updateTime as string,
    }));

  return {
    id: place.id,
    name: place.displayName?.text ?? 'Posto sem nome',
    address: place.formattedAddress,
    location: { lat, lng },
    googleMapsUri: place.googleMapsUri,
    rating: place.rating,
    userRatingCount: place.userRatingCount,
    openNow: place.currentOpeningHours?.openNow,
    fuelPrices,
  };
}
