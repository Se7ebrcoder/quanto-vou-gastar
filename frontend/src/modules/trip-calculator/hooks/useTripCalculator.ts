import { useMemo } from 'react';
import { useFuelPricesStore } from '@/modules/fuel/store/fuel-prices.store';
import { findVehicle, useVehiclesStore } from '@/modules/vehicles/store/vehicles.store';
import { buildTripEstimate } from '../services/trip-calculator.service';
import { useTripDraftStore } from '../store/trip-draft.store';

/** Recalcula a estimativa automaticamente sempre que qualquer dado muda. */
export function useTripCalculator() {
  const draft = useTripDraftStore();
  const vehicles = useVehiclesStore((s) => s.vehicles);
  const prices = useFuelPricesStore((s) => s.prices);

  const vehicle = findVehicle(vehicles, draft.vehicleId);
  const pricePerLiter = draft.fuelType ? (prices[draft.fuelType]?.price ?? null) : null;

  const result = useMemo(
    () => buildTripEstimate({ draft, vehicle, pricePerLiter }),
    [draft, vehicle, pricePerLiter],
  );
  return { result, vehicle, pricePerLiter, draft };
}
