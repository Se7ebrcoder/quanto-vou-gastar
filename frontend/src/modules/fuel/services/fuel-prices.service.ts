import { PRICE_HISTORY_LIMIT } from '../constants/fuel.constants';
import type { FuelPriceRecord, FuelType } from '../types/fuel.types';
import { pricePerLiterSchema } from '../validators/fuel.validator';

/**
 * Regra de negócio: aplica um novo preço ao registro.
 * Com recordHistory=false o preço atual muda sem gerar entrada no histórico
 * (usado enquanto o usuário digita); a entrada é registrada ao confirmar.
 */
export function applyPrice(
  current: FuelPriceRecord | undefined,
  fuelType: FuelType,
  price: number,
  now: Date = new Date(),
  recordHistory = true,
): FuelPriceRecord {
  const valid = pricePerLiterSchema.parse(price);
  const informedAt = now.toISOString();
  const history = current?.history ?? [];
  const changed = !current || current.price !== valid;
  const shouldRecord = recordHistory && history[0]?.price !== valid;
  return {
    fuelType,
    price: valid,
    updatedAt: changed ? informedAt : current.updatedAt,
    history: shouldRecord ? [{ price: valid, informedAt }, ...history].slice(0, PRICE_HISTORY_LIMIT) : history,
  };
}
