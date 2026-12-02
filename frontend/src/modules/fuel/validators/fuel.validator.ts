import { z } from 'zod';
import { MAX_PRICE_PER_LITER } from '../constants/fuel.constants';

export const fuelTypeSchema = z.enum(['gasolina_comum', 'gasolina_aditivada', 'etanol', 'diesel']);

export const pricePerLiterSchema = z
  .number({ error: 'Informe o preço.' })
  .positive('O preço deve ser maior que zero.')
  .max(MAX_PRICE_PER_LITER, `Preço acima de R$ ${MAX_PRICE_PER_LITER} por litro parece incorreto.`);

/** Valida um preço por litro e devolve a mensagem de erro, se houver. */
export function validatePrice(value: number | null): string | null {
  if (value === null) return 'Informe o preço por litro.';
  const result = pricePerLiterSchema.safeParse(value);
  return result.success ? null : (result.error.issues[0]?.message ?? 'Preço inválido.');
}
