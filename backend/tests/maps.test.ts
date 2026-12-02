import { describe, expect, it } from 'vitest';
import { fakeFetch, makeApp } from './helpers';

describe('GET /api/v1/maps/geocode', () => {
  it('geocodifica um endereço', async () => {
    const { fetchFn, calls } = fakeFetch(200, {
      status: 'OK',
      results: [{ formatted_address: 'Av. Paulista, São Paulo', place_id: 'p1', geometry: { location: { lat: -23.56, lng: -46.65 } } }],
    });
    const app = await makeApp(fetchFn);
    const response = await app.inject({ method: 'GET', url: '/api/v1/maps/geocode?address=Av.%20Paulista' });
    expect(response.statusCode).toBe(200);
    expect(response.json().data.results[0]).toEqual({
      location: { lat: -23.56, lng: -46.65 },
      formattedAddress: 'Av. Paulista, São Paulo',
      placeId: 'p1',
    });
    expect(calls[0]?.url).toContain('language=pt-BR');
  });

  it('faz geocodificação reversa com lat/lng', async () => {
    const { fetchFn, calls } = fakeFetch(200, { status: 'OK', results: [] });
    const app = await makeApp(fetchFn);
    await app.inject({ method: 'GET', url: '/api/v1/maps/geocode?lat=-23.5&lng=-46.6' });
    expect(calls[0]?.url).toContain('latlng=-23.5%2C-46.6');
  });

  it('retorna 404 para endereço não encontrado', async () => {
    const { fetchFn } = fakeFetch(200, { status: 'ZERO_RESULTS' });
    const app = await makeApp(fetchFn);
    const response = await app.inject({ method: 'GET', url: '/api/v1/maps/geocode?address=xyzxyz' });
    expect(response.statusCode).toBe(404);
    expect(response.json().error.code).toBe('ADDRESS_NOT_FOUND');
  });

  it('exige address ou lat/lng', async () => {
    const { fetchFn } = fakeFetch(200, {});
    const app = await makeApp(fetchFn);
    const response = await app.inject({ method: 'GET', url: '/api/v1/maps/geocode' });
    expect(response.statusCode).toBe(400);
  });
});
