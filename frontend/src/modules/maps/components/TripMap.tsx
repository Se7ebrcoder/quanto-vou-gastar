import { Fragment, useMemo } from 'react';
import { AdvancedMarker, ColorScheme, Map, Polyline, type MapMouseEvent } from '@vis.gl/react-google-maps';
import { Fuel } from 'lucide-react';
import type { GasStation, GeoPoint, LatLng } from '@qvg/shared';
import { useThemeStore } from '@/app/theme/theme.store';
import { env, isGoogleMapsConfigured } from '@/constants/env';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';
import { decodePolyline } from '@/modules/routes/utils/polyline';
import { DEFAULT_MAP_CENTER, DEFAULT_MAP_ZOOM } from '../constants/maps.constants';
import type { PointTarget } from '../types/maps.types';
import { MapFitBounds } from './MapFitBounds';
import { MapUnavailable } from './MapUnavailable';

export interface MapRouteLine {
  id: string;
  encodedPolyline: string;
  selected: boolean;
  /** Cor da linha selecionada (ida/volta). */
  color: string;
  onSelect?: () => void;
}

interface TripMapProps {
  origin: GeoPoint | null;
  destination: GeoPoint | null;
  /** Paradas intermediárias (null = ainda não preenchida, não exibida). */
  stops?: Array<GeoPoint | null>;
  routes?: MapRouteLine[];
  stations?: GasStation[];
  selectedStationId?: string | null;
  onStationSelect?: (station: GasStation) => void;
  /** Quando definido, um toque no mapa define este ponto. */
  pickTarget?: PointTarget | null;
  onPick?: (target: PointTarget, location: LatLng) => void;
  onMarkerMove?: (target: 'origin' | 'destination', location: LatLng) => void;
  onStopMove?: (index: number, location: LatLng) => void;
  className?: string;
  /** Mapa de fundo em tela cheia (sem borda/raio, sem controles). */
  fullBleed?: boolean;
  /** Espaço reservado nas bordas ao enquadrar a rota (ex.: cartão de busca e painel por cima do mapa). */
  fitPadding?: number | google.maps.Padding;
}

/** Marcador em gota com letra/número (A = origem, B = destino), nas cores do tema. */
function DropPin({ color, label }: { color: string; label: string }) {
  return (
    // A moldura (viewBox) cobre o pino inteiro com a borda branca: círculo de raio 14 centrado em y=-24
    // vai de y=-39 a y=1 (com a borda), e de x=-15 a x=15. Folga extra evita cortes no Safari.
    <svg width="34" height="42" viewBox="-17 -41 34 42" overflow="visible" style={{ overflow: 'visible', filter: 'drop-shadow(0 2px 3px rgba(0,0,0,.3))' }} aria-hidden>
      <path d="M0 0 C-4 -8 -14 -14 -14 -24 A14 14 0 1 1 14 -24 C14 -14 4 -8 0 0Z" fill={color} stroke="#fff" strokeWidth="2" />
      <text x="0" y="-20" textAnchor="middle" fontFamily="Manrope Variable, Manrope, sans-serif" fontSize="12" fontWeight="800" fill="#fff">{label}</text>
    </svg>
  );
}

const PIN_COLORS = {
  light: { accent: '#0F766E', orange: '#E8900C', stop: '#4E5F5C', alt: '#7F8D8A' },
  dark: { accent: '#2BB3A3', orange: '#F2A33A', stop: '#A2B2AE', alt: '#6F807C' },
} as const;

export function TripMap({
  origin,
  destination,
  stops = [],
  routes = [],
  stations = [],
  selectedStationId,
  onStationSelect,
  pickTarget,
  onPick,
  onMarkerMove,
  onStopMove,
  className = 'h-72 sm:h-96',
  fullBleed = false,
  fitPadding = 48,
}: TripMapProps) {
  const online = useOnlineStatus();
  const theme = useThemeStore((s) => s.resolved);
  const colors = PIN_COLORS[theme];
  const decoded = useMemo(
    () => routes.map((route) => ({ ...route, path: decodePolyline(route.encodedPolyline) })),
    [routes],
  );

  const fitPoints = useMemo(() => {
    const selected = decoded.filter((r) => r.selected).flatMap((r) => r.path);
    const points = [origin?.location, ...stops.map((s) => s?.location), destination?.location].filter((p): p is LatLng => Boolean(p));
    return selected.length > 0 ? [...points, ...selected] : points;
  }, [decoded, origin, destination, stops]);

  const fitKey = [origin?.location.lat, origin?.location.lng, destination?.location.lat, destination?.location.lng, stops.length, decoded.filter((r) => r.selected).map((r) => r.id).join(), JSON.stringify(fitPadding)].join('|');

  if (!isGoogleMapsConfigured) {
    return (
      <div className={className}>
        <MapUnavailable fullBleed={fullBleed} reason="Configure VITE_GOOGLE_MAPS_BROWSER_KEY para exibir o mapa. A pesquisa de endereços continua funcionando pelo servidor." />
      </div>
    );
  }
  if (!online) {
    return (
      <div className={className}>
        <MapUnavailable fullBleed={fullBleed} reason="Sem conexão com a internet. Os cálculos com rotas já salvas continuam disponíveis." />
      </div>
    );
  }

  const handleClick = (event: MapMouseEvent) => {
    const latLng = event.detail.latLng;
    if (pickTarget && latLng && onPick) onPick(pickTarget, latLng);
  };

  const dragEnd = (target: 'origin' | 'destination') => (event: google.maps.MapMouseEvent) => {
    const latLng = event.latLng?.toJSON();
    if (latLng) onMarkerMove?.(target, latLng);
  };
  const stopDragEnd = (index: number) => (event: google.maps.MapMouseEvent) => {
    const latLng = event.latLng?.toJSON();
    if (latLng) onStopMove?.(index, latLng);
  };

  return (
    <div className={`${className} overflow-hidden ${fullBleed ? '' : 'rounded-[20px]'} ${pickTarget ? 'cursor-crosshair' : ''}`}>
      <Map
        mapId={env.googleMapsMapId}
        defaultCenter={DEFAULT_MAP_CENTER}
        defaultZoom={DEFAULT_MAP_ZOOM}
        gestureHandling="greedy"
        disableDefaultUI
        zoomControl={!fullBleed}
        fullscreenControl={!fullBleed}
        colorScheme={theme === 'dark' ? ColorScheme.DARK : ColorScheme.LIGHT}
        clickableIcons={false}
        onClick={handleClick}
        draggableCursor={pickTarget ? 'crosshair' : undefined}
      >
        {decoded
          .filter((r) => !r.selected)
          .map((route) => (
            <Polyline key={route.id} path={route.path} strokeColor={colors.alt} strokeOpacity={0.6} strokeWeight={5} clickable={Boolean(route.onSelect)} onClick={route.onSelect} zIndex={1} />
          ))}
        {decoded
          .filter((r) => r.selected)
          .map((route) => (
            <Fragment key={route.id}>
              {/* Contorno claro de 11px + linha de 5px, como no design. */}
              <Polyline path={route.path} strokeColor="#ffffff" strokeOpacity={theme === 'dark' ? 0.25 : 1} strokeWeight={11} zIndex={2} />
              <Polyline path={route.path} strokeColor={route.color === 'accent' ? colors.accent : route.color === 'orange' ? colors.orange : route.color} strokeOpacity={1} strokeWeight={5} zIndex={3} />
            </Fragment>
          ))}

        {origin && (
          <AdvancedMarker position={origin.location} title={`Origem: ${origin.label}`} draggable={Boolean(onMarkerMove)} onDragEnd={dragEnd('origin')} zIndex={10}>
            <DropPin color={colors.accent} label="A" />
          </AdvancedMarker>
        )}
        {destination && (
          <AdvancedMarker position={destination.location} title={`Destino: ${destination.label}`} draggable={Boolean(onMarkerMove)} onDragEnd={dragEnd('destination')} zIndex={10}>
            <DropPin color={colors.orange} label="B" />
          </AdvancedMarker>
        )}

        {stops.map(
          (stop, index) =>
            stop && (
              <AdvancedMarker key={`stop-${index}`} position={stop.location} title={`Parada ${index + 1}: ${stop.label}`} draggable={Boolean(onStopMove)} onDragEnd={stopDragEnd(index)} zIndex={9}>
                <DropPin color={colors.stop} label={String(index + 1)} />
              </AdvancedMarker>
            ),
        )}

        {stations.map((station) => (
          <AdvancedMarker key={station.id} position={station.location} title={station.name} onClick={() => onStationSelect?.(station)} zIndex={selectedStationId === station.id ? 9 : 5}>
            <span className={`grid size-8 place-items-center rounded-full border-2 border-[#fff] shadow-md ${selectedStationId === station.id ? 'scale-110 bg-orange' : 'bg-ink'}`}>
              <Fuel size={15} className="text-bg" aria-hidden />
            </span>
          </AdvancedMarker>
        ))}

        <MapFitBounds points={fitPoints} fitKey={fitKey} padding={fitPadding} />
      </Map>
    </div>
  );
}
