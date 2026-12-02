import { describe, expect, it } from 'vitest';
import { fakeFetch, makeApp } from './helpers';

const place = {
  id: 'abc',
  displayName: { text: 'Posto Central' },
  formattedAddress: 'Rua A, 1',
  location: { latitude: -23.5, longitude: -46.6 },
  googleMapsUri: 'https://maps.google.com/?cid=1',
  currentOpeningHours: { openNow: true },
  fuelOptions: {
    fuelPrices: [
      { type: 'REGULAR_UNLEADED', price: { currencyCode: 'BRL', units: '6', nanos: 190_000_000 }, updateTime: '2026-11-30T10:00:00Z' },
      { type: 'DIESEL', price: { currencyCode: 'BRL', units: '6' } },
    ],
  },
};

describe('gas stations', () => {
  it('pesquisa postos ao longo da rota e mantém só preços com data', async () => {
    const { fetchFn, calls } = fakeFetch(200, { places: [place, { id: 'semLocal' }] });
    const app = await makeApp(fetchFn);
    const response = await app.inject({
      method: 'POST',
      url: '/api/v1/gas-stations/near-route',
      payload: { encodedPolyline: '_p~iF~ps|U_ulLnnqC' },
    });
    expect(response.statusCode).toBe(200);
    const { data } = response.json();
    expect(data.source).toBe('google-places');
    expect(data.stations).toHaveLength(1);
    expect(data.stations[0].fuelPrices).toEqual([
      { type: 'REGULAR_UNLEADED', currencyCode: 'BRL', price: 6.19, updatedAt: '2026-11-30T10:00:00Z' },
    ]);
    expect(calls[0]?.url).toContain('places:searchText');
    expect(JSON.parse(String(calls[0]?.init?.body)).searchAlongRouteParameters.polyline.encodedPolyline).toBe(
      '_p~iF~ps|U_ulLnnqC',
    );
  });

  it('pesquisa postos próximos a um ponto', async () => {
    const { fetchFn, calls } = fakeFetch(200, { places: [place] });
    const app = await makeApp(fetchFn);
    const response = await app.inject({
      method: 'POST',
      url: '/api/v1/gas-stations/search',
      payload: { center: { lat: -23.5, lng: -46.6 }, radiusMeters: 3000 },
    });
    expect(response.statusCode).toBe(200);
    expect(calls[0]?.url).toContain('places:searchNearby');
  });

  it('valida a polyline', async () => {
    const { fetchFn } = fakeFetch(200, {});
    const app = await makeApp(fetchFn);
    const response = await app.inject({ method: 'POST', url: '/api/v1/gas-stations/near-route', payload: {} });
    expect(response.statusCode).toBe(400);
  });
});

describe('health e 404', () => {
  it('responde health', async () => {
    const { fetchFn } = fakeFetch(200, {});
    const app = await makeApp(fetchFn);
    const response = await app.inject({ method: 'GET', url: '/api/v1/health' });
    expect(response.json().data).toEqual({ status: 'ok', googleMapsConfigured: true });
  });

  it('padroniza 404', async () => {
    const { fetchFn } = fakeFetch(200, {});
    const app = await makeApp(fetchFn);
    const response = await app.inject({ method: 'GET', url: '/api/v1/nada' });
    expect(response.statusCode).toBe(404);
    expect(response.json().error.code).toBe('NOT_FOUND');
  });
});
