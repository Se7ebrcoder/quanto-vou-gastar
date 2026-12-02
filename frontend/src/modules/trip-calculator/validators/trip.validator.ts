import type { TripDraft } from '../store/trip-draft.store';

/** Verifica os pontos da viagem antes de calcular. */
export function validateTripPoints(draft: Pick<TripDraft, 'origin' | 'destination' | 'stops'>): string[] {
  const issues: string[] = [];
  if (!draft.origin) issues.push('Defina a origem.');
  draft.stops.forEach((stop, index) => {
    if (!stop) issues.push(`Preencha ou remova a parada ${index + 1}.`);
  });
  if (!draft.destination) issues.push('Defina o destino.');
  if (
    draft.origin &&
    draft.destination &&
    draft.origin.location.lat === draft.destination.location.lat &&
    draft.origin.location.lng === draft.destination.location.lng
  ) {
    issues.push('Origem e destino são o mesmo ponto.');
  }
  return issues;
}
