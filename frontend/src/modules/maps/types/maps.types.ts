import type { GeoPoint } from '@qvg/shared';

/** Ponto que um toque no mapa vai definir. "stop" adiciona uma nova parada. */
export type PointTarget = 'origin' | 'destination' | 'stop';

export interface PlaceSuggestion {
  id: string;
  primary: string;
  secondary?: string;
  /** Resolve a sugestão em um ponto com coordenadas. */
  resolve: () => Promise<GeoPoint>;
}
