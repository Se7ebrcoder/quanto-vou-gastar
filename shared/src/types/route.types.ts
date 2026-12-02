import type { LatLng } from './geo.types';

/** Valor monetário estimado retornado por serviços externos. */
export interface MoneyEstimate {
  currencyCode: string;
  amount: number;
}

/** Trecho entre dois pontos consecutivos (origem/paradas/destino) de uma rota. */
export interface RouteSegment {
  distanceMeters: number;
  durationSeconds: number;
}

/** Uma rota calculada pelas vias reais (Google Routes API). */
export interface RouteOption {
  /** Índice da rota na resposta (0 = rota principal). */
  index: number;
  /** Distância percorrida pelas vias, em metros. */
  distanceMeters: number;
  /** Tempo estimado de deslocamento, em segundos. */
  durationSeconds: number;
  /**
   * Trechos entre os pontos da rota, na ordem (um por parada + 1).
   * Ausente em registros antigos do histórico (equivale a um único trecho).
   */
  segments?: RouteSegment[];
  /** Polyline codificada (formato Google Encoded Polyline). */
  encodedPolyline: string;
  /** Descrição curta da rota (ex.: "BR-116"). */
  description?: string;
  /** Rótulos do Google (DEFAULT_ROUTE, DEFAULT_ROUTE_ALTERNATE, ...). */
  labels: string[];
  /** Pedágios estimados pelo Google, quando disponíveis para a região. */
  tollEstimates?: MoneyEstimate[];
  /** Indica que a rota possui pedágio, mesmo sem preço conhecido. */
  hasTolls?: boolean;
  warnings: string[];
}

export interface RouteCalculationRequest {
  origin: LatLng;
  destination: LatLng;
  /** Paradas intermediárias, na ordem de visita. */
  intermediates?: LatLng[];
  alternatives?: boolean;
}

export interface RouteCalculationResponse {
  routes: RouteOption[];
  /** Momento em que a rota foi calculada (ISO 8601). */
  calculatedAt: string;
}
