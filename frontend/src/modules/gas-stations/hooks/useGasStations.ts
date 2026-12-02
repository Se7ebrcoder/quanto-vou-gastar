import { useQuery } from '@tanstack/react-query';
import type { LatLng } from '@qvg/shared';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';
import { NEARBY_RADIUS_METERS } from '../constants/gas-stations.constants';
import { searchStationsNearPoint, searchStationsNearRoute } from '../services/gas-stations.service';

export type StationSearch = { kind: 'route'; encodedPolyline: string } | { kind: 'point'; center: LatLng } | null;

/**
 * Busca postos. Os resultados ficam só em memória por alguns minutos (não são persistidos),
 * para não tratar informação externa antiga como atual.
 */
export function useGasStations(search: StationSearch) {
  const online = useOnlineStatus();
  return useQuery({
    queryKey: ['gas-stations', search],
    enabled: search !== null && online,
    staleTime: 5 * 60_000,
    gcTime: 10 * 60_000,
    retry: 1,
    queryFn: ({ signal }) => {
      if (!search) throw new Error('Sem parâmetros de busca.');
      return search.kind === 'route'
        ? searchStationsNearRoute(search.encodedPolyline, signal)
        : searchStationsNearPoint(search.center, NEARBY_RADIUS_METERS, signal);
    },
  });
}
