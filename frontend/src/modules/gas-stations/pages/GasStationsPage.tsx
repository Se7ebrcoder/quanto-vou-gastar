import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { Fuel } from 'lucide-react';
import type { LatLng } from '@qvg/shared';
import { Alert } from '@/components/feedback/Alert';
import { EmptyState } from '@/components/feedback/EmptyState';
import { Spinner } from '@/components/feedback/Spinner';
import { Toggle } from '@/components/forms/Toggle';
import { PageHeader } from '@/components/navigation/PageHeader';
import { Button } from '@/components/ui/Button';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { useGeolocation } from '@/hooks/useGeolocation';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';
import { TripMap, type MapRouteLine } from '@/modules/maps/components/TripMap';
import { decodePolyline } from '@/modules/routes/utils/polyline';
import { selectedLegRoute, useTripDraftStore } from '@/modules/trip-calculator/store/trip-draft.store';
import { errorMessage } from '@/services/api-client';
import { formatDateTime } from '@/utils/format';
import { prepareStations } from '../calculations/station-filters';
import { STATION_FUEL_FILTER_LABELS, STATION_SCOPE_LABELS } from '../constants/gas-stations.constants';
import { useGasStations, type StationSearch } from '../hooks/useGasStations';
import type { StationFuelFilter, StationScope } from '../types/gas-stations.types';
import { StationCard } from '../components/StationCard';

export function GasStationsPage() {
  const draft = useTripDraftStore();
  const online = useOnlineStatus();
  const geolocation = useGeolocation();

  // Usa a rota de ida; em "somente volta", a rota de volta.
  const route = selectedLegRoute(draft, draft.mode === 'return' ? 'return' : 'outbound');
  const [scope, setScope] = useState<StationScope>(route ? 'route' : 'me');
  const [filter, setFilter] = useState<StationFuelFilter>('all');
  const [includeUnknown, setIncludeUnknown] = useState(true);
  const [myLocation, setMyLocation] = useState<LatLng | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const routePath = useMemo(() => (route ? decodePolyline(route.encodedPolyline) : []), [route]);

  const referencePoint: LatLng | null =
    scope === 'origin' ? (draft.origin?.location ?? null) : scope === 'destination' ? (draft.destination?.location ?? null) : scope === 'me' ? myLocation : null;

  const search: StationSearch =
    scope === 'route' ? (route ? { kind: 'route', encodedPolyline: route.encodedPolyline } : null) : referencePoint ? { kind: 'point', center: referencePoint } : null;

  const query = useGasStations(search);

  const stations = useMemo(
    () =>
      prepareStations({
        stations: query.data?.stations ?? [],
        reference: scope === 'route' ? { path: routePath } : referencePoint ? { point: referencePoint } : null,
        filter,
        includeUnknown,
      }),
    [query.data, scope, routePath, referencePoint, filter, includeUnknown],
  );

  const hiddenUnknown = filter !== 'all' && !includeUnknown ? (query.data?.stations.filter((s) => s.fuelPrices.length === 0).length ?? 0) : 0;
  const mapRoutes: MapRouteLine[] = route ? [{ id: 'route', encodedPolyline: route.encodedPolyline, selected: true, color: 'accent' }] : [];
  const scopes: StationScope[] = ['route', 'origin', 'destination', 'me'];
  const distanceLabel = scope === 'route' ? 'da rota' : scope === 'me' ? 'de você' : scope === 'origin' ? 'da origem' : 'do destino';

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Postos no caminho" description="Postos próximos ao seu trajeto, com dados do Google Maps." />

      {!online && <Alert tone="offline">A pesquisa de postos precisa de conexão com a internet.</Alert>}

      <div className="flex flex-col gap-3">
        <div className="no-scrollbar -mx-[18px] flex gap-2 overflow-x-auto px-[18px] md:mx-0 md:px-0" role="radiogroup" aria-label="Onde procurar">
          {scopes.map((s) => {
            const disabled = (s === 'route' && !route) || (s === 'origin' && !draft.origin) || (s === 'destination' && !draft.destination);
            return (
              <button
                key={s}
                type="button"
                role="radio"
                aria-checked={scope === s}
                disabled={disabled}
                onClick={async () => {
                  setScope(s);
                  setSelectedId(null);
                  if (s === 'me' && !myLocation) setMyLocation(await geolocation.locate());
                }}
                className={`h-9 shrink-0 rounded-[18px] border px-3.5 text-[13px] font-bold whitespace-nowrap transition-colors duration-200 disabled:opacity-40 ${scope === s ? 'border-accent bg-accent text-accent-ink' : 'border-line bg-surface text-ink-2'}`}
              >
                {STATION_SCOPE_LABELS[s]}
              </button>
            );
          })}
        </div>
        <SegmentedControl<StationFuelFilter>
          label="Combustível"
          tone="ink"
          value={filter}
          onChange={setFilter}
          options={(Object.keys(STATION_FUEL_FILTER_LABELS) as StationFuelFilter[]).map((f) => ({ value: f, label: STATION_FUEL_FILTER_LABELS[f] }))}
        />
        {filter !== 'all' && (
          <Toggle
            label="Mostrar postos sem informação de combustíveis"
            description="Nem todos os postos têm combustíveis publicados no Google."
            checked={includeUnknown}
            onChange={setIncludeUnknown}
          />
        )}
        {!route && (
          <p className="text-xs text-ink-3">
            Para buscar no trajeto, <Link to="/" className="font-bold text-accent-text underline">calcule uma viagem</Link> primeiro.
          </p>
        )}
        {geolocation.error && scope === 'me' && <Alert tone="warning">{geolocation.error}</Alert>}
      </div>

      <div className="relative">
      <TripMap
        origin={draft.origin}
        destination={draft.destination}
        routes={mapRoutes}
        stations={stations}
        selectedStationId={selectedId}
        onStationSelect={(s) => setSelectedId(s.id)}
        className="h-[200px] sm:h-96"
      />
      {query.data && (
        <span className="absolute bottom-3 left-3 rounded-xl bg-surface px-2.5 py-1 text-xs font-bold text-ink shadow-[0_2px_10px_var(--color-shadow)]">
          {stations.length} {stations.length === 1 ? 'posto' : 'postos'} {scope === 'route' ? 'no trajeto' : 'próximos'}
        </span>
      )}
      </div>

      {query.isFetching && <Spinner label="Buscando postos…" />}
      {query.isError && (
        <Alert tone="error" action={<Button size="sm" variant="ghost" onClick={() => void query.refetch()}>Tentar de novo</Button>}>
          {errorMessage(query.error)}
        </Alert>
      )}
      {scope === 'me' && !myLocation && !geolocation.loading && !geolocation.error && (
        <Button variant="secondary" onClick={async () => setMyLocation(await geolocation.locate())}>Usar minha localização</Button>
      )}

      {query.data && (
        <>
          <p className="text-xs text-ink-3">
            {stations.length} {stations.length === 1 ? 'posto' : 'postos'} · fonte: Google Maps · consultado em {formatDateTime(query.data.fetchedAt)}
            {hiddenUnknown > 0 && ` · ${hiddenUnknown} sem informação de combustíveis ocultados`}. Distâncias aproximadas, em linha reta {distanceLabel}.
          </p>
          {stations.length === 0 ? (
            <EmptyState icon={<Fuel size={26} />} title="Nenhum posto encontrado" description="Tente outro filtro ou outra região." />
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {stations.map((station) => (
                <StationCard key={station.id} station={station} distanceLabel={distanceLabel} selected={selectedId === station.id} onSelect={() => setSelectedId(station.id)} />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
