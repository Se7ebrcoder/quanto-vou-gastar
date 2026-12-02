import { useEffect } from 'react';
import { useMap } from '@vis.gl/react-google-maps';
import type { LatLng } from '@qvg/shared';
import { boundsOf } from '@/modules/routes/utils/polyline';
import { POINT_ZOOM } from '../constants/maps.constants';

/** Enquadra o mapa nos pontos informados sempre que a "chave" muda. */
export function MapFitBounds({ points, fitKey, padding = 48 }: { points: LatLng[]; fitKey: string; padding?: number | google.maps.Padding }) {
  const map = useMap();
  useEffect(() => {
    if (!map || points.length === 0) return;
    if (points.length === 1) {
      map.panTo(points[0]!);
      map.setZoom(POINT_ZOOM);
      return;
    }
    const bounds = boundsOf(points);
    if (bounds) map.fitBounds(bounds, padding);
    // Reenquadra apenas quando a chave muda, para não brigar com o usuário que está movendo o mapa.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, fitKey]);
  return null;
}
