import type { FuelType } from '../types/fuel.types';

export const FUEL_TYPES: FuelType[] = ['gasolina_comum', 'gasolina_aditivada', 'etanol', 'diesel'];

export const FUEL_LABELS: Record<FuelType, string> = {
  gasolina_comum: 'Gasolina comum',
  gasolina_aditivada: 'Gasolina aditivada',
  etanol: 'Etanol',
  diesel: 'Diesel',
};

/** Cores de identificação dos combustíveis (iguais no tema claro e escuro). */
export const FUEL_COLORS: Record<FuelType, string> = {
  gasolina_comum: 'bg-[#E8900C]',
  gasolina_aditivada: 'bg-[#E4572E]',
  etanol: 'bg-[#17A673]',
  diesel: 'bg-[#5B6472]',
};

/** Máximo de registros guardados no histórico de preços de cada combustível. */
export const PRICE_HISTORY_LIMIT = 20;
/** Teto de sanidade para preço por litro (evita erros de digitação como 629 em vez de 6,29). */
export const MAX_PRICE_PER_LITER = 50;
