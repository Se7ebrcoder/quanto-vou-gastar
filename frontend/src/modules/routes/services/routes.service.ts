import type { LatLng, RouteCalculationResponse } from '@qvg/shared';
import { apiRequest } from '@/services/api-client';
import type { LegDirection } from '@/modules/trip-calculator/types/trip.types';
import type { LegRoutes } from '../types/route.types';
import { pointsForDirection, type TripPoints } from '../utils/waypoints';

/**
 * Solicita ao backend a rota real mais rápida (Google Routes API, considerando o trânsito),
 * opcionalmente com paradas intermediárias. Sem rotas alternativas: o app só calcula o custo.
 */
export async function fetchRoutes(
  origin: LatLng,
  destination: LatLng,
  intermediates: LatLng[] = [],
  signal?: AbortSignal,
) {
  return apiRequest<RouteCalculationResponse>('/routes/calculate', {
    method: 'POST',
    body: { origin, destination, intermediates },
    signal,
  });
}

/**
 * Calcula um sentido da viagem (ida ou volta) passando pelas paradas.
 * A volta é calculada no sentido inverso, pois pode diferir da ida.
 */
export async function fetchLegRoutes(direction: LegDirection, points: TripPoints, signal?: AbortSignal): Promise<LegRoutes> {
  const sequence = pointsForDirection(direction, points).map((p) => p.location);
  const response = await fetchRoutes(sequence[0]!, sequence[sequence.length - 1]!, sequence.slice(1, -1), signal);
  return { direction, routes: response.routes, calculatedAt: response.calculatedAt };
}
