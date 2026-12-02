import type { RouteOption } from '@qvg/shared';
import { parseGoogleDuration, parseGoogleMoney } from '../../shared/utils/http-client';
import type { GoogleRoute } from './google-routes.types';

/** Converte uma rota do Google para o contrato interno. Rotas sem distância ou traçado são descartadas. */
export function mapGoogleRoute(route: GoogleRoute, index: number): RouteOption | null {
  const encodedPolyline = route.polyline?.encodedPolyline;
  if (!route.distanceMeters || !encodedPolyline) return null;

  const tollInfo = route.travelAdvisory?.tollInfo;
  const tollEstimates = (tollInfo?.estimatedPrice ?? []).map((price) => ({
    currencyCode: price.currencyCode ?? 'BRL',
    amount: parseGoogleMoney(price),
  }));

  return {
    index,
    distanceMeters: route.distanceMeters,
    durationSeconds: parseGoogleDuration(route.duration),
    segments: (route.legs ?? []).map((leg) => ({
      distanceMeters: leg.distanceMeters ?? 0,
      durationSeconds: parseGoogleDuration(leg.duration),
    })),
    encodedPolyline,
    description: route.description,
    labels: route.routeLabels ?? [],
    hasTolls: tollInfo !== undefined,
    tollEstimates: tollEstimates.length > 0 ? tollEstimates : undefined,
    warnings: route.warnings ?? [],
  };
}
