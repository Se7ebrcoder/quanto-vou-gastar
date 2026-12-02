export type TripMode = 'outbound' | 'return' | 'round';
export type LegDirection = 'outbound' | 'return';

/** Trecho entre dois pontos consecutivos (ex.: origem → parada 1), com rótulos para exibição. */
export interface SegmentInput {
  from: string;
  to: string;
  distanceMeters: number;
  durationSeconds: number;
}

/** Sentido da viagem (ida ou volta) com distância real (pelas vias) já calculada. */
export interface TripLegInput {
  direction: LegDirection;
  distanceMeters: number;
  durationSeconds: number;
  /** Trechos entre paradas; a soma corresponde à distância do sentido. */
  segments?: SegmentInput[];
}

export interface SegmentCost {
  from: string;
  to: string;
  distanceKm: number;
  durationSeconds: number;
  liters: number;
  cost: number;
}

export interface LegCost {
  direction: LegDirection;
  distanceKm: number;
  durationSeconds: number;
  liters: number;
  /** Custo com precisão interna (sem arredondamento). */
  cost: number;
  /** Custo de cada trecho entre paradas (ausente em registros antigos do histórico). */
  segments?: SegmentCost[];
}

export interface TripCostResult {
  legs: LegCost[];
  totalDistanceKm: number;
  totalDurationSeconds: number;
  totalLiters: number;
  /** Custo total de combustível com precisão interna. Arredondar apenas na exibição. */
  fuelCost: number;
  kmPerLiter: number;
  pricePerLiter: number;
}
