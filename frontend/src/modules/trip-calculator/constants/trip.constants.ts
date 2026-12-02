import type { LegDirection, TripMode } from '../types/trip.types';

export const TRIP_MODE_LABELS: Record<TripMode, string> = {
  outbound: 'Somente ida',
  return: 'Somente volta',
  round: 'Ida e volta',
};

export const LEG_LABELS: Record<LegDirection, string> = {
  outbound: 'Ida',
  return: 'Volta',
};

/** Trechos que compõem cada modalidade. Cada trecho é calculado separadamente. */
export const LEGS_BY_MODE: Record<TripMode, LegDirection[]> = {
  outbound: ['outbound'],
  return: ['return'],
  round: ['outbound', 'return'],
};
