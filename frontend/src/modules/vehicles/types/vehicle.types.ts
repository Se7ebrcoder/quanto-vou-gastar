import type { FuelType } from '@/modules/fuel/types/fuel.types';

export type VehicleKind = 'carro' | 'moto' | 'outro';

/** Consumo em km/l de um combustível. Todos opcionais: o usuário informa o que souber. */
export interface FuelConsumption {
  city?: number;
  highway?: number;
  /** Consumo médio geral / personalizado do veículo. */
  average?: number;
}

export interface Vehicle {
  id: string;
  name: string;
  brand?: string;
  model?: string;
  kind: VehicleKind;
  /** Consumo por combustível. Só combustíveis presentes aqui são compatíveis com o veículo. */
  consumption: Partial<Record<FuelType, FuelConsumption>>;
  createdAt: string;
  updatedAt: string;
}

/** Qual consumo usar no cálculo. "custom" = valor digitado na simulação. */
export type ConsumptionProfile = 'city' | 'highway' | 'average' | 'custom';

export type ConsumptionResolution =
  | { ok: true; kmPerLiter: number; profileUsed: ConsumptionProfile; isFallback: boolean }
  | { ok: false; reason: string };
