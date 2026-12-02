import type { GeoPoint } from '@qvg/shared';
import type { LegDirection } from '@/modules/trip-calculator/types/trip.types';

export const MAX_STOPS = 8;

export interface TripPoints {
  origin: GeoPoint;
  destination: GeoPoint;
  /** Paradas intermediárias da ida, na ordem de visita. */
  stops: GeoPoint[];
  /** Se a volta repassa pelas paradas (em ordem inversa) ou vai direto ao ponto de partida. */
  returnViaStops: boolean;
}

/**
 * Sequência de pontos percorridos em cada sentido.
 * - Ida: origem → paradas → destino.
 * - Volta: destino → (paradas em ordem inversa, se configurado) → origem.
 */
export function pointsForDirection(direction: LegDirection, points: TripPoints): GeoPoint[] {
  if (direction === 'outbound') return [points.origin, ...points.stops, points.destination];
  const returnStops = points.returnViaStops ? [...points.stops].reverse() : [];
  return [points.destination, ...returnStops, points.origin];
}

/** Rótulos "A → B" de cada trecho de um sentido. */
export function segmentLabels(direction: LegDirection, points: TripPoints): Array<{ from: string; to: string }> {
  const sequence = pointsForDirection(direction, points);
  return sequence.slice(0, -1).map((point, i) => ({ from: point.label, to: sequence[i + 1]!.label }));
}
