import { describe, expect, it } from 'vitest';
import type { GasStation } from '@qvg/shared';
import { googleMapsUrl, prepareStations, stationOffersFuel } from '../calculations/station-filters';

/** Posto sobre o meridiano 0,5 a uma latitude (≈ distância ao traçado no equador). */
const station = (id: string, lat: number, fuels: string[] = []): GasStation => ({
  id,
  name: id,
  location: { lat, lng: 0.5 },
  fuelPrices: fuels.map((type) => ({ type, currencyCode: 'BRL', price: 6, updatedAt: '2026-11-01T00:00:00Z' })),
});

describe('filtros de postos', () => {
  it('identifica combustível oferecido ou desconhecido', () => {
    expect(stationOffersFuel(station('a', 0, ['E100']), 'etanol')).toBe(true);
    expect(stationOffersFuel(station('a', 0, ['DIESEL']), 'etanol')).toBe(false);
    expect(stationOffersFuel(station('a', 0), 'etanol')).toBeNull();
    expect(stationOffersFuel(station('a', 0), 'all')).toBe(true);
  });

  it('ordena pela distância até o traçado e aplica filtro', () => {
    const path = [{ lat: 0, lng: 0 }, { lat: 0, lng: 1 }];
    const stations = [station('longe', 0.05, ['DIESEL']), station('perto', 0.001, ['DIESEL']), station('semInfo', 0.0005), station('gasolina', 0.0002, ['REGULAR_UNLEADED'])];
    const onlyKnown = prepareStations({ stations, reference: { path }, filter: 'diesel', includeUnknown: false });
    expect(onlyKnown.map((s) => s.id)).toEqual(['perto', 'longe']);
    const withUnknown = prepareStations({ stations, reference: { path }, filter: 'diesel', includeUnknown: true });
    expect(withUnknown.map((s) => s.id)).toEqual(['semInfo', 'perto', 'longe']);
    expect(withUnknown[1]!.distanceMeters).toBeCloseTo(111, -1);
  });

  it('gera link do Google Maps', () => {
    expect(googleMapsUrl({ ...station('x', 0), googleMapsUri: 'https://maps.google.com/?cid=1' })).toBe('https://maps.google.com/?cid=1');
    expect(googleMapsUrl(station('id 1', 0))).toContain('query_place_id=id%201');
  });
});
