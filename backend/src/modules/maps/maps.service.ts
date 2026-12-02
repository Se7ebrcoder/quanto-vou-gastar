import type { GeocodeResponse, LatLng } from '@qvg/shared';
import type { GoogleGeocodingClient } from '../../integrations/google-maps/google-geocoding.client';

export class MapsService {
  constructor(private readonly geocoding: Pick<GoogleGeocodingClient, 'geocodeAddress' | 'reverseGeocode'>) {}

  async geocode(query: { address?: string; location?: LatLng }): Promise<GeocodeResponse> {
    const results = query.address
      ? await this.geocoding.geocodeAddress(query.address)
      : await this.geocoding.reverseGeocode(query.location as LatLng);
    return { results: results.slice(0, 5) };
  }
}
