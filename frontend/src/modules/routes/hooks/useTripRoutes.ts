import { useEffect } from 'react';
import { useQueries } from '@tanstack/react-query';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';
import { errorMessage } from '@/services/api-client';
import { LEGS_BY_MODE } from '@/modules/trip-calculator/constants/trip.constants';
import { tripPoints, useTripDraftStore } from '@/modules/trip-calculator/store/trip-draft.store';
import type { LegDirection } from '@/modules/trip-calculator/types/trip.types';
import { fetchLegRoutes } from '../services/routes.service';

const OFFLINE_MESSAGE =
  'Sem conexão: não é possível calcular novas rotas agora. Viagens do histórico podem ser refeitas offline.';

/**
 * Calcula automaticamente as rotas dos trechos necessários sempre que
 * origem, destino ou modalidade mudam. Rotas já presentes no rascunho (inclusive
 * vindas do histórico) são reaproveitadas, permitindo cálculos offline.
 */
export function useTripRoutes() {
  const origin = useTripDraftStore((s) => s.origin);
  const destination = useTripDraftStore((s) => s.destination);
  const stops = useTripDraftStore((s) => s.stops);
  const returnViaStops = useTripDraftStore((s) => s.returnViaStops);
  const mode = useTripDraftStore((s) => s.mode);
  const routes = useTripDraftStore((s) => s.routes);
  const setLegRoutes = useTripDraftStore((s) => s.setLegRoutes);
  const online = useOnlineStatus();

  // Só calcula quando origem, destino e todas as paradas estão definidos.
  const points = tripPoints({ origin, destination, stops, returnViaStops });
  const missing: LegDirection[] = points ? LEGS_BY_MODE[mode].filter((leg) => !routes[leg]) : [];

  const queries = useQueries({
    queries: missing.map((direction) => ({
      queryKey: ['route', direction, points && [points.origin.location, points.stops.map((p) => p.location), points.destination.location, points.returnViaStops]],
      queryFn: ({ signal }: { signal: AbortSignal }) => fetchLegRoutes(direction, points!, signal),
      enabled: online,
      staleTime: Infinity,
      retry: 1,
    })),
  });

  // Copia as rotas obtidas para o rascunho (persistido e salvo no histórico).
  const fetched = queries.map((q) => q.data).filter((d) => d !== undefined);
  useEffect(() => {
    fetched.forEach(setLegRoutes);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fetched.map((d) => `${d.direction}:${d.calculatedAt}`).join('|'), setLegRoutes]);

  const failed = queries.find((q) => q.isError);
  const error = missing.length > 0 && !online ? OFFLINE_MESSAGE : failed ? errorMessage(failed.error) : null;

  return {
    loading: queries.some((q) => q.isFetching),
    error,
    retry: () => queries.forEach((q) => q.isError && void q.refetch()),
  };
}
