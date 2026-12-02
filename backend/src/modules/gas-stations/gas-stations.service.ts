import type { GasStationSearchResponse, LatLng } from '@qvg/shared';
import type { GooglePlacesClient } from '../../integrations/google-places/google-places.client';

export class GasStationsService {
  constructor(private readonly places: Pick<GooglePlacesClient, 'searchAlongRoute' | 'searchNearby'>) {}

  async nearRoute(encodedPolyline: string): Promise<GasStationSearchResponse> {
    const stations = await this.places.searchAlongRoute(encodedPolyline);
    return { stations, source: 'google-places', fetchedAt: new Date().toISOString() };
  }

  async nearPoint(center: LatLng, radiusMeters: number): Promise<GasStationSearchResponse> {
    const stations = await this.places.searchNearby(center, radiusMeters);
    return { stations, source: 'google-places', fetchedAt: new Date().toISOString() };
  }
}
