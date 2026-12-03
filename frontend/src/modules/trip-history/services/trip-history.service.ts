import type { LegRoutes } from '@/modules/routes/types/route.types';
import type { TripDraft } from '@/modules/trip-calculator/store/trip-draft.store';
import type { TripEstimate } from '@/modules/trip-calculator/types/trip-estimate.types';
import type { LegDirection } from '@/modules/trip-calculator/types/trip.types';
import { roundMoney } from '@/utils/format';
import { createId } from '@/utils/id';
import type { TripRecord } from '../types/trip-history.types';

/** Monta o registro de histórico a partir da viagem atual. */
export function createTripRecord(params: { draft: TripDraft; estimate: TripEstimate; now?: Date }): TripRecord {
  const { draft, estimate, now = new Date() } = params;
  if (!draft.origin || !draft.destination) throw new Error('Origem e destino são obrigatórios.');
  const { cost } = estimate;
  return {
    id: createId(),
    createdAt: now.toISOString(),
    origin: draft.origin,
    destination: draft.destination,
    stops: draft.stops.filter((stop) => stop !== null),
    returnViaStops: draft.returnViaStops,
    mode: draft.mode,
    routes: draft.routes,
    kmPerLiter: estimate.kmPerLiter,
    pricePerLiter: estimate.pricePerLiter,
    totals: {
      legs: cost.legs,
      distanceKm: cost.totalDistanceKm,
      durationSeconds: cost.totalDurationSeconds,
      liters: cost.totalLiters,
      total: roundMoney(cost.fuelCost),
    },
  };
}

/**
 * Converte um registro em rascunho para refazer a viagem (inclusive offline, pois as rotas vêm salvas).
 * Em registros antigos, mantém apenas a rota que tinha sido escolhida.
 */
export function tripRecordToDraft(record: TripRecord): Partial<TripDraft> {
  const leg = (direction: LegDirection): LegRoutes | null => {
    const saved = record.routes[direction];
    if (!saved) return null;
    const chosen = saved.routes[record.selectedRoute?.[direction] ?? 0] ?? saved.routes[0];
    return chosen ? { ...saved, routes: [chosen] } : null;
  };
  return {
    origin: record.origin,
    destination: record.destination,
    stops: record.stops ?? [],
    returnViaStops: record.returnViaStops ?? false,
    mode: record.mode,
    routes: { outbound: leg('outbound'), return: leg('return') },
    kmPerLiter: record.kmPerLiter,
    pricePerLiter: record.pricePerLiter,
  };
}
