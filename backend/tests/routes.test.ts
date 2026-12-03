import { describe, expect, it } from 'vitest';
import { fakeFetch, makeApp } from './helpers';

const validBody = { origin: { lat: -23.55, lng: -46.63 }, destination: { lat: -22.9, lng: -43.2 } };

describe('POST /api/v1/routes/calculate', () => {
  it('retorna rotas reais mapeadas a partir da Routes API', async () => {
    const { fetchFn, calls } = fakeFetch(200, {
      routes: [
        {
          distanceMeters: 432_100,
          duration: '19800s',
          description: 'BR-116',
          routeLabels: ['DEFAULT_ROUTE'],
          polyline: { encodedPolyline: '_p~iF~ps|U_ulLnnqC' },
          travelAdvisory: { tollInfo: { estimatedPrice: [{ currencyCode: 'BRL', units: '85', nanos: 500_000_000 }] } },
        },
        { distanceMeters: 450_000, duration: '21000s', polyline: { encodedPolyline: 'abc' } },
        { duration: '10s' },
      ],
    });
    const app = await makeApp(fetchFn);
    const response = await app.inject({ method: 'POST', url: '/api/v1/routes/calculate', payload: validBody });

    expect(response.statusCode).toBe(200);
    const { data } = response.json();
    expect(data.routes).toHaveLength(2);
    expect(data.routes[0]).toMatchObject({
      distanceMeters: 432_100,
      durationSeconds: 19_800,
      hasTolls: true,
      tollEstimates: [{ currencyCode: 'BRL', amount: 85.5 }],
    });
    expect(data.routes[1].hasTolls).toBe(false);

    const sent = JSON.parse(String(calls[0]?.init?.body));
    expect(sent.travelMode).toBe('DRIVE');
    // Só a rota mais rápida: o app não oferece rotas alternativas.
    expect(sent.computeAlternativeRoutes).toBe(false);
    expect((calls[0]?.init?.headers as Record<string, string>)['X-Goog-Api-Key']).toBe('test-key');
  });

  it('envia paradas intermediárias e devolve os trechos, sem pedir alternativas', async () => {
    const { fetchFn, calls } = fakeFetch(200, {
      routes: [
        {
          distanceMeters: 150_000,
          duration: '6000s',
          polyline: { encodedPolyline: 'abc' },
          legs: [
            { distanceMeters: 93_000, duration: '3600s' },
            { distanceMeters: 57_000, duration: '2400s' },
          ],
        },
      ],
    });
    const app = await makeApp(fetchFn);
    const response = await app.inject({
      method: 'POST',
      url: '/api/v1/routes/calculate',
      payload: { ...validBody, intermediates: [{ lat: -22.9, lng: -47.06 }] },
    });
    expect(response.statusCode).toBe(200);
    expect(response.json().data.routes[0].segments).toEqual([
      { distanceMeters: 93_000, durationSeconds: 3600 },
      { distanceMeters: 57_000, durationSeconds: 2400 },
    ]);
    const sent = JSON.parse(String(calls[0]?.init?.body));
    expect(sent.intermediates).toEqual([{ location: { latLng: { latitude: -22.9, longitude: -47.06 } } }]);
    expect(sent.computeAlternativeRoutes).toBe(false);
    expect((calls[0]?.init?.headers as Record<string, string>)['X-Goog-FieldMask']).toContain('routes.legs.distanceMeters');
  });

  it('limita a quantidade de paradas', async () => {
    const { fetchFn, calls } = fakeFetch(200, {});
    const app = await makeApp(fetchFn);
    const intermediates = Array.from({ length: 26 }, () => ({ lat: -23, lng: -46 }));
    const response = await app.inject({ method: 'POST', url: '/api/v1/routes/calculate', payload: { ...validBody, intermediates } });
    expect(response.statusCode).toBe(400);
    expect(calls).toHaveLength(0);
  });

  it('rejeita coordenadas inválidas com 400', async () => {
    const { fetchFn, calls } = fakeFetch(200, {});
    const app = await makeApp(fetchFn);
    const response = await app.inject({
      method: 'POST',
      url: '/api/v1/routes/calculate',
      payload: { origin: { lat: 200, lng: 0 }, destination: validBody.destination },
    });
    expect(response.statusCode).toBe(400);
    expect(response.json().error.code).toBe('VALIDATION_ERROR');
    expect(calls).toHaveLength(0);
  });

  it('retorna 404 quando não há rota', async () => {
    const { fetchFn } = fakeFetch(200, {});
    const app = await makeApp(fetchFn);
    const response = await app.inject({ method: 'POST', url: '/api/v1/routes/calculate', payload: validBody });
    expect(response.statusCode).toBe(404);
    expect(response.json().error.code).toBe('ROUTE_NOT_FOUND');
  });

  it('retorna 502 quando o serviço externo falha, sem expor detalhes', async () => {
    const { fetchFn } = fakeFetch(503, { error: { message: 'internal stuff' } });
    const app = await makeApp(fetchFn);
    const response = await app.inject({ method: 'POST', url: '/api/v1/routes/calculate', payload: validBody });
    expect(response.statusCode).toBe(502);
    expect(response.body).not.toContain('internal stuff');
  });

  it('retorna 503 quando a chave do servidor não está configurada', async () => {
    const { fetchFn } = fakeFetch(200, {});
    const app = await makeApp(fetchFn, { GOOGLE_MAPS_SERVER_KEY: '' });
    const response = await app.inject({ method: 'POST', url: '/api/v1/routes/calculate', payload: validBody });
    expect(response.statusCode).toBe(503);
    expect(response.json().error.code).toBe('EXTERNAL_SERVICE_NOT_CONFIGURED');
  });
});
