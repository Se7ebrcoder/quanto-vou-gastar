import type { GeocodeResult, LatLng } from '@qvg/shared';
import { AppError } from '../../shared/errors/app-error';
import { requestJson, type FetchFn } from '../../shared/utils/http-client';

const GEOCODE_URL = 'https://maps.googleapis.com/maps/api/geocode/json';

interface GoogleGeocodeResponse {
  status: string;
  results?: Array<{
    formatted_address?: string;
    place_id?: string;
    geometry?: { location?: { lat?: number; lng?: number } };
  }>;
}

export interface GoogleGeocodingClientOptions {
  apiKey: string;
  timeoutMs: number;
  fetchFn?: FetchFn;
}

/**
 * Cliente da Google Geocoding API (endereço → coordenadas e coordenadas → endereço).
 * Documentação: https://developers.google.com/maps/documentation/geocoding/requests-geocoding
 */
export class GoogleGeocodingClient {
  private readonly fetchFn: FetchFn;

  constructor(private readonly options: GoogleGeocodingClientOptions) {
    this.fetchFn = options.fetchFn ?? fetch;
  }

  geocodeAddress(address: string): Promise<GeocodeResult[]> {
    return this.request({ address });
  }

  reverseGeocode(location: LatLng): Promise<GeocodeResult[]> {
    return this.request({ latlng: `${location.lat},${location.lng}` });
  }

  private async request(params: Record<string, string>): Promise<GeocodeResult[]> {
    if (!this.options.apiKey) throw AppError.notConfigured();
    const query = new URLSearchParams({ ...params, key: this.options.apiKey, language: 'pt-BR', region: 'br' });
    const { body } = await requestJson<GoogleGeocodeResponse>(this.fetchFn, `${GEOCODE_URL}?${query}`, {
      timeoutMs: this.options.timeoutMs,
    });

    switch (body.status) {
      case 'OK':
        break;
      case 'ZERO_RESULTS':
        throw AppError.notFound('ADDRESS_NOT_FOUND', 'Endereço não encontrado.');
      case 'INVALID_REQUEST':
        throw AppError.validation(undefined, 'Endereço ou coordenadas inválidos.');
      case 'REQUEST_DENIED':
        throw AppError.externalUnavailable('O serviço de geocodificação recusou a requisição. Verifique a chave.');
      default:
        throw AppError.externalUnavailable();
    }

    return (body.results ?? []).flatMap((result) => {
      const lat = result.geometry?.location?.lat;
      const lng = result.geometry?.location?.lng;
      if (lat === undefined || lng === undefined) return [];
      return [{ location: { lat, lng }, formattedAddress: result.formatted_address ?? '', placeId: result.place_id }];
    });
  }
}
