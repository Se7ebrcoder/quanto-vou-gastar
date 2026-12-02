import type { LatLng, RouteOption } from '@qvg/shared';
import { AppError } from '../../shared/errors/app-error';
import { requestJson, type FetchFn } from '../../shared/utils/http-client';
import { mapGoogleRoute } from './google-routes.mapper';
import type { GoogleComputeRoutesResponse } from './google-routes.types';

const COMPUTE_ROUTES_URL = 'https://routes.googleapis.com/directions/v2:computeRoutes';
const FIELD_MASK = [
  'routes.distanceMeters',
  'routes.duration',
  'routes.description',
  'routes.routeLabels',
  'routes.warnings',
  'routes.polyline.encodedPolyline',
  'routes.legs.distanceMeters',
  'routes.legs.duration',
  'routes.travelAdvisory.tollInfo',
].join(',');

export interface GoogleRoutesClientOptions {
  apiKey: string;
  timeoutMs: number;
  fetchFn?: FetchFn;
}

/**
 * Cliente da Google Routes API (computeRoutes).
 * Retorna rotas calculadas pelas vias reais — nunca distância em linha reta.
 * Documentação: https://developers.google.com/maps/documentation/routes/compute_route_directions
 */
export class GoogleRoutesClient {
  private readonly fetchFn: FetchFn;

  constructor(private readonly options: GoogleRoutesClientOptions) {
    this.fetchFn = options.fetchFn ?? fetch;
  }

  /**
   * Com paradas intermediárias a Routes API não calcula rotas alternativas,
   * por isso elas só são pedidas quando não há paradas.
   */
  async computeRoutes(
    origin: LatLng,
    destination: LatLng,
    alternatives: boolean,
    intermediates: LatLng[] = [],
  ): Promise<RouteOption[]> {
    if (!this.options.apiKey) throw AppError.notConfigured();

    const { status, body } = await requestJson<GoogleComputeRoutesResponse>(this.fetchFn, COMPUTE_ROUTES_URL, {
      method: 'POST',
      timeoutMs: this.options.timeoutMs,
      headers: { 'X-Goog-Api-Key': this.options.apiKey, 'X-Goog-FieldMask': FIELD_MASK },
      body: {
        origin: { location: { latLng: { latitude: origin.lat, longitude: origin.lng } } },
        destination: { location: { latLng: { latitude: destination.lat, longitude: destination.lng } } },
        intermediates: intermediates.map((point) => ({
          location: { latLng: { latitude: point.lat, longitude: point.lng } },
        })),
        travelMode: 'DRIVE',
        routingPreference: 'TRAFFIC_UNAWARE',
        computeAlternativeRoutes: alternatives && intermediates.length === 0,
        extraComputations: ['TOLLS'],
        languageCode: 'pt-BR',
        regionCode: 'BR',
        units: 'METRIC',
      },
    });

    if (status === 400) {
      throw AppError.notFound('ROUTE_NOT_FOUND', 'Não foi possível calcular uma rota entre os pontos informados.');
    }
    if (status === 401 || status === 403) {
      throw AppError.externalUnavailable('O serviço de rotas recusou a requisição. Verifique a chave do Google Maps.');
    }
    if (status >= 400) throw AppError.externalUnavailable();

    const routes = (body.routes ?? [])
      .map((route, index) => mapGoogleRoute(route, index))
      .filter((route): route is RouteOption => route !== null);

    if (routes.length === 0) {
      throw AppError.notFound('ROUTE_NOT_FOUND', 'Nenhuma rota de carro encontrada entre os pontos informados.');
    }
    return routes;
  }
}
