import type { GasStation } from '@qvg/shared';
import type { FuelType } from '@/modules/fuel/types/fuel.types';

/** Onde procurar postos. */
export type StationScope = 'route' | 'origin' | 'destination' | 'me';

/** Filtro por combustível (baseado nos dados publicados pela fonte). */
export type StationFuelFilter = 'all' | 'gasolina' | 'etanol' | 'diesel';

/** Preço informado manualmente pelo usuário para um posto. */
export interface StationPriceReport {
  /** `${stationId}:${fuelType}` */
  id: string;
  stationId: string;
  stationName: string;
  fuelType: FuelType;
  price: number;
  informedAt: string;
}

export interface StationWithDistance extends GasStation {
  /** Distância aproximada até a rota ou ao ponto de referência (m). Somente para exibição. */
  distanceMeters: number | null;
  /** O posto oferece o combustível filtrado? null = a fonte não informa. */
  offersFilteredFuel: boolean | null;
}
