import type { TripDraft } from '@/modules/trip-calculator/store/trip-draft.store';
import type { TripEstimate } from '@/modules/trip-calculator/types/trip-estimate.types';
import type { Vehicle } from '@/modules/vehicles/types/vehicle.types';
import { roundMoney } from '@/utils/format';
import { createId } from '@/utils/id';
import type { TripRecord } from '../types/trip-history.types';

/** Monta o registro de histórico a partir da simulação atual. */
export function createTripRecord(params: {
  draft: TripDraft;
  estimate: TripEstimate;
  vehicle: Vehicle | null;
  now?: Date;
}): TripRecord {
  const { draft, estimate, vehicle, now = new Date() } = params;
  if (!draft.origin || !draft.destination) throw new Error('Origem e destino são obrigatórios.');
  const { cost, split } = estimate;
  return {
    id: createId(),
    createdAt: now.toISOString(),
    origin: draft.origin,
    destination: draft.destination,
    stops: draft.stops.filter((stop) => stop !== null),
    returnViaStops: draft.returnViaStops,
    mode: draft.mode,
    routes: draft.routes,
    selectedRoute: draft.selectedRoute,
    vehicle: vehicle ? { id: vehicle.id, name: vehicle.name } : null,
    fuelType: estimate.fuelType,
    consumptionProfile: estimate.consumption.profileUsed,
    kmPerLiter: estimate.consumption.kmPerLiter,
    pricePerLiter: estimate.pricePerLiter,
    passengers: draft.passengers,
    includeDriver: draft.includeDriver,
    participants: split.participants,
    expenses: draft.expenses,
    totals: {
      legs: cost.legs,
      distanceKm: cost.totalDistanceKm,
      durationSeconds: cost.totalDurationSeconds,
      liters: cost.totalLiters,
      fuelCost: roundMoney(cost.fuelCost),
      expensesTotal: roundMoney(split.expensesTotal),
      total: roundMoney(split.total),
      perPerson: split.perPerson === null ? null : roundMoney(split.perPerson),
    },
  };
}

/**
 * Converte um registro em rascunho para refazer a simulação (inclusive offline, pois as rotas vêm salvas).
 * Se o veículo foi excluído, usa o consumo registrado como personalizado.
 */
export function tripRecordToDraft(record: TripRecord, existingVehicleIds: string[]): Partial<TripDraft> {
  const vehicleStillExists = record.vehicle !== null && existingVehicleIds.includes(record.vehicle.id);
  return {
    origin: record.origin,
    destination: record.destination,
    stops: record.stops ?? [],
    returnViaStops: record.returnViaStops ?? false,
    mode: record.mode,
    routes: record.routes,
    selectedRoute: record.selectedRoute,
    vehicleId: vehicleStillExists ? record.vehicle!.id : null,
    fuelType: record.fuelType,
    consumptionProfile: vehicleStillExists ? record.consumptionProfile : 'custom',
    customKmPerLiter: vehicleStillExists ? null : record.kmPerLiter,
    passengers: record.passengers,
    includeDriver: record.includeDriver,
    expenses: record.expenses,
    showResults: true,
  };
}
