import type { GasStation, LatLng } from '@qvg/shared';
import { AppError } from '../../shared/errors/app-error';
import { requestJson, type FetchFn } from '../../shared/utils/http-client';
import { mapGooglePlace } from './google-places.mapper';
import type { GooglePlacesResponse } from './google-places.types';

const BASE_URL = 'https://places.googleapis.com/v1';
const PLACE_FIELDS = [
  'id',
  'displayName',
  'formattedAddress',
  'location',
  'googleMapsUri',
  'rating',
  'userRatingCount',
  'currentOpeningHours.openNow',
  'fuelOptions',
];
const FIELD_MASK = PLACE_FIELDS.map((f) => `places.${f}`).join(',');

export interface GooglePlacesClientOptions {
  apiKey: string;
  timeoutMs: number;
  fetchFn?: FetchFn;
}

/**
 * Cliente da Google Places API (New) para postos de combustível.
 * - searchAlongRoute: Text Search com searchAlongRouteParameters (postos ao longo da polyline).
 * - searchNearby: Nearby Search em um raio ao redor de um ponto.
 * Documentação: https://developers.google.com/maps/documentation/places/web-service/search-along-route
 */
export class GooglePlacesClient {
  private readonly fetchFn: FetchFn;

  constructor(private readonly options: GooglePlacesClientOptions) {
    this.fetchFn = options.fetchFn ?? fetch;
  }

  async searchAlongRoute(encodedPolyline: string): Promise<GasStation[]> {
    return this.post('places:searchText', {
      textQuery: 'posto de combustível',
      includedType: 'gas_station',
      strictTypeFiltering: true,
      pageSize: 20,
      languageCode: 'pt-BR',
      regionCode: 'BR',
      searchAlongRouteParameters: { polyline: { encodedPolyline } },
    });
  }

  async searchNearby(center: LatLng, radiusMeters: number): Promise<GasStation[]> {
    return this.post('places:searchNearby', {
      includedTypes: ['gas_station'],
      maxResultCount: 20,
      rankPreference: 'DISTANCE',
      languageCode: 'pt-BR',
      regionCode: 'BR',
      locationRestriction: {
        circle: { center: { latitude: center.lat, longitude: center.lng }, radius: radiusMeters },
      },
    });
  }

  private async post(path: string, body: unknown): Promise<GasStation[]> {
    if (!this.options.apiKey) throw AppError.notConfigured();
    const { status, body: response } = await requestJson<GooglePlacesResponse>(this.fetchFn, `${BASE_URL}/${path}`, {
      method: 'POST',
      timeoutMs: this.options.timeoutMs,
      headers: { 'X-Goog-Api-Key': this.options.apiKey, 'X-Goog-FieldMask': FIELD_MASK },
      body,
    });
    if (status === 401 || status === 403) {
      throw AppError.externalUnavailable('O serviço de locais recusou a requisição. Verifique a chave do Google Maps.');
    }
    if (status >= 400) throw AppError.externalUnavailable('Não foi possível pesquisar postos no momento.');

    return (response.places ?? [])
      .map(mapGooglePlace)
      .filter((station): station is GasStation => station !== null);
  }
}
