import type { FuelType } from '@/modules/fuel/types/fuel.types';
import { FUEL_TYPES } from '@/modules/fuel/constants/fuel.constants';
import { CONSUMPTION_PROFILE_LABELS } from '../constants/vehicle.constants';
import type { ConsumptionProfile, ConsumptionResolution, FuelConsumption, Vehicle } from '../types/vehicle.types';

const isPositive = (value: number | undefined | null): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value > 0;

/** Combustíveis com pelo menos um consumo válido cadastrado (compatíveis com o veículo). */
export function getCompatibleFuels(vehicle: Vehicle): FuelType[] {
  return FUEL_TYPES.filter((fuel) => {
    const c = vehicle.consumption[fuel];
    return Boolean(c && (isPositive(c.city) || isPositive(c.highway) || isPositive(c.average)));
  });
}

export function isFuelCompatible(vehicle: Vehicle, fuel: FuelType): boolean {
  return getCompatibleFuels(vehicle).includes(fuel);
}

/** Perfis disponíveis (com valor) para um combustível do veículo. */
export function availableProfiles(consumption: FuelConsumption | undefined): ConsumptionProfile[] {
  if (!consumption) return [];
  return (['city', 'highway', 'average'] as const).filter((p) => isPositive(consumption[p]));
}

/**
 * Define o consumo (km/l) usado na simulação.
 * - "custom": usa o valor digitado pelo usuário.
 * - demais perfis: usa o valor do veículo para o combustível escolhido; se o perfil pedido não
 *   estiver cadastrado, usa a média geral e, por fim, o outro perfil disponível — sinalizando isFallback.
 * Nunca assume que o rendimento com gasolina e etanol é igual.
 */
export function resolveConsumption(params: {
  vehicle: Vehicle | null;
  fuelType: FuelType | null;
  profile: ConsumptionProfile;
  customKmPerLiter: number | null;
}): ConsumptionResolution {
  const { vehicle, fuelType, profile, customKmPerLiter } = params;

  if (profile === 'custom') {
    return isPositive(customKmPerLiter)
      ? { ok: true, kmPerLiter: customKmPerLiter, profileUsed: 'custom', isFallback: false }
      : { ok: false, reason: 'Informe um consumo personalizado maior que zero (km/l).' };
  }
  if (!vehicle) return { ok: false, reason: 'Selecione um veículo ou use um consumo personalizado.' };
  if (!fuelType) return { ok: false, reason: 'Selecione o combustível.' };

  const consumption = vehicle.consumption[fuelType];
  if (!isFuelCompatible(vehicle, fuelType) || !consumption) {
    return { ok: false, reason: `O veículo "${vehicle.name}" não tem consumo cadastrado para este combustível.` };
  }

  const order: ConsumptionProfile[] = [profile, 'average', 'city', 'highway'];
  for (const candidate of order) {
    if (candidate === 'custom') continue;
    const value = consumption[candidate];
    if (isPositive(value)) {
      return { ok: true, kmPerLiter: value, profileUsed: candidate, isFallback: candidate !== profile };
    }
  }
  return { ok: false, reason: `Consumo "${CONSUMPTION_PROFILE_LABELS[profile]}" não cadastrado.` };
}
