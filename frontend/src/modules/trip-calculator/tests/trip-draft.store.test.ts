import { beforeEach, describe, expect, it } from 'vitest';
import type { GeoPoint } from '@qvg/shared';
import { initialTripDraft, tripPoints, useTripDraftStore } from '../store/trip-draft.store';

const p = (label: string): GeoPoint => ({ label, location: { lat: label.length, lng: 0 }, source: 'search' });
const leg = (direction: 'outbound' | 'return') => ({ direction, calculatedAt: '', routes: [] });

beforeEach(() => useTripDraftStore.setState({ ...initialTripDraft }));

describe('paradas no rascunho', () => {
  it('adiciona, preenche, reordena e remove paradas', () => {
    const s = useTripDraftStore.getState;
    s().addStop();
    s().setStop(0, p('Campinas'));
    s().addStop(p('Limeira'));
    expect(s().stops.map((x) => x?.label)).toEqual(['Campinas', 'Limeira']);
    s().moveStop(1, -1);
    expect(s().stops.map((x) => x?.label)).toEqual(['Limeira', 'Campinas']);
    s().removeStop(0);
    expect(s().stops.map((x) => x?.label)).toEqual(['Campinas']);
  });

  it('mudar paradas invalida as rotas calculadas', () => {
    useTripDraftStore.setState({ routes: { outbound: leg('outbound'), return: leg('return') } });
    useTripDraftStore.getState().addStop(p('X'));
    expect(useTripDraftStore.getState().routes).toEqual({ outbound: null, return: null });
  });

  it('inverter origem e destino inverte as paradas', () => {
    useTripDraftStore.setState({ origin: p('SP'), destination: p('RP'), stops: [p('Campinas'), p('Limeira')] });
    useTripDraftStore.getState().swapPoints();
    const { origin, destination, stops } = useTripDraftStore.getState();
    expect([origin?.label, ...stops.map((x) => x?.label), destination?.label]).toEqual(['RP', 'Limeira', 'Campinas', 'SP']);
  });

  it('tripPoints só existe com todos os pontos preenchidos', () => {
    expect(tripPoints({ origin: p('A'), destination: p('B'), stops: [null], returnViaStops: false })).toBeNull();
    expect(tripPoints({ origin: p('A'), destination: p('B'), stops: [p('C')], returnViaStops: true })?.stops).toHaveLength(1);
  });
});
