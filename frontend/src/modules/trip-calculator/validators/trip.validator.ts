import type { TripDraft } from '../store/trip-draft.store';

/** Acima disso, o consumo ou o preço provavelmente foi digitado errado. */
export const MAX_KM_PER_LITER = 100;
export const MAX_PRICE_PER_LITER = 50;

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

/** Quantos km o carro faz com 1 litro. Devolve a mensagem de erro, se houver. */
export function validateKmPerLiter(value: number | null): string | null {
  if (value === null) return 'Informe quantos km seu carro faz por litro.';
  if (!(value > 0)) return 'O consumo deve ser maior que zero.';
  if (value > MAX_KM_PER_LITER) return `Consumo acima de ${MAX_KM_PER_LITER} km/l parece incorreto.`;
  return null;
}

/** Preço do litro de combustível. Devolve a mensagem de erro, se houver. */
export function validatePrice(value: number | null): string | null {
  if (value === null) return 'Informe o preço do litro.';
  if (!(value > 0)) return 'O preço deve ser maior que zero.';
  if (value > MAX_PRICE_PER_LITER) return `Preço acima de R$ ${MAX_PRICE_PER_LITER} por litro parece incorreto.`;
  return null;
}
