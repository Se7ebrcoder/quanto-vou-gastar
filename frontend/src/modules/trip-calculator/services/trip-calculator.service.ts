import { validatePrice } from '@/modules/fuel/validators/fuel.validator';
import { splitTripCost } from '@/modules/passengers/calculations/cost-split';
import { resolveConsumption } from '@/modules/vehicles/calculations/consumption';
import type { Vehicle } from '@/modules/vehicles/types/vehicle.types';
import { CalculationError } from '../calculations/calculation-error';
import { calculateTripCost } from '../calculations/trip-cost';
import { LEG_LABELS, LEGS_BY_MODE } from '../constants/trip.constants';
import { segmentLabels } from '@/modules/routes/utils/waypoints';
import { selectedLegRoute, tripPoints, type TripDraft } from '../store/trip-draft.store';
import type { SegmentInput } from '../types/trip.types';
import type { SelectedLeg, TripEstimateResult } from '../types/trip-estimate.types';
import { validateTripPoints } from '../validators/trip.validator';

/**
 * Orquestra a estimativa: rotas reais selecionadas + consumo resolvido + preço → custo e divisão.
 * Função pura: não acessa rede nem armazenamento.
 */
export function buildTripEstimate(params: {
  draft: TripDraft;
  vehicle: Vehicle | null;
  pricePerLiter: number | null;
}): TripEstimateResult {
  const { draft, vehicle, pricePerLiter } = params;
  const issues = validateTripPoints(draft);

  const legs: SelectedLeg[] = [];
  for (const direction of LEGS_BY_MODE[draft.mode]) {
    const route = selectedLegRoute(draft, direction);
    if (route) legs.push({ direction, route });
    else if (draft.origin && draft.destination) issues.push(`Rota de ${LEG_LABELS[direction].toLowerCase()} ainda não calculada.`);
  }

  const consumption = resolveConsumption({
    vehicle,
    fuelType: draft.fuelType,
    // Sem veículo, o único consumo possível é o personalizado.
    profile: vehicle ? draft.consumptionProfile : 'custom',
    customKmPerLiter: draft.customKmPerLiter,
  });
  if (!consumption.ok) issues.push(consumption.reason);

  const priceIssue = validatePrice(pricePerLiter);
  if (priceIssue) issues.push(priceIssue);

  if (issues.length > 0 || !consumption.ok || pricePerLiter === null) return { status: 'incomplete', issues };

  try {
    const points = tripPoints(draft);
    const cost = calculateTripCost({
      legs: legs.map(({ direction, route }) => {
        const labels = points ? segmentLabels(direction, points) : [];
        // Usa os trechos devolvidos pelo Google; sem eles (registros antigos), um único trecho.
        const raw = route.segments?.length === labels.length ? route.segments : [{ distanceMeters: route.distanceMeters, durationSeconds: route.durationSeconds }];
        const segments: SegmentInput[] = raw.map((segment, i) => ({
          from: raw.length === labels.length ? labels[i]!.from : (labels[0]?.from ?? ''),
          to: raw.length === labels.length ? labels[i]!.to : (labels[labels.length - 1]?.to ?? ''),
          distanceMeters: segment.distanceMeters,
          durationSeconds: segment.durationSeconds,
        }));
        return { direction, distanceMeters: route.distanceMeters, durationSeconds: route.durationSeconds, segments };
      }),
      kmPerLiter: consumption.kmPerLiter,
      pricePerLiter,
    });
    const split = splitTripCost({
      fuelCost: cost.fuelCost,
      expenses: draft.expenses,
      passengers: draft.passengers,
      includeDriver: draft.includeDriver,
    });
    return {
      status: 'ready',
      estimate: {
        mode: draft.mode,
        legs,
        fuelType: draft.fuelType,
        consumption: {
          kmPerLiter: consumption.kmPerLiter,
          profileUsed: consumption.profileUsed,
          isFallback: consumption.isFallback,
        },
        pricePerLiter,
        cost,
        split,
      },
    };
  } catch (error) {
    if (error instanceof CalculationError) return { status: 'incomplete', issues: [error.message] };
    throw error;
  }
}
