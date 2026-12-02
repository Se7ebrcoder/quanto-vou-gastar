export type FuelType = 'gasolina_comum' | 'gasolina_aditivada' | 'etanol' | 'diesel';

export interface FuelPriceEntry {
  price: number;
  /** Data em que o usuário informou o preço (ISO 8601). */
  informedAt: string;
}

/** Preço atual de um combustível + histórico de preços informados pelo usuário. */
export interface FuelPriceRecord {
  fuelType: FuelType;
  price: number;
  updatedAt: string;
  history: FuelPriceEntry[];
}
