import type { Page } from '@playwright/test';

/**
 * Respostas SIMULADAS do backend, usadas apenas nos testes E2E
 * (não há chamadas reais ao Google durante os testes).
 */
export async function mockBackend(page: Page) {
  await page.route('**/api/v1/maps/geocode**', async (route) => {
    const url = new URL(route.request().url());
    const address = url.searchParams.get('address') ?? '';
    const lower = address.toLowerCase();
    const result = lower.includes('campinas')
      ? { location: { lat: -22.9056, lng: -47.0608 }, formattedAddress: 'Campinas, SP, Brasil', placeId: 'campinas' }
      : lower.includes('limeira')
        ? { location: { lat: -22.5647, lng: -47.4017 }, formattedAddress: 'Limeira, SP, Brasil', placeId: 'limeira' }
        : { location: { lat: -23.5505, lng: -46.6333 }, formattedAddress: 'São Paulo, SP, Brasil', placeId: 'sp' };
    await route.fulfill({ json: { data: { results: [result] } } });
  });

  await page.route('**/api/v1/routes/calculate', async (route) => {
    const body = route.request().postDataJSON() as { origin: { lat: number }; intermediates?: unknown[] };
    const outbound = body.origin.lat < -23; // sai de SP
    if (body.intermediates?.length) {
      // SP → Campinas (parada) → Limeira, devolvendo um trecho por parada
      await route.fulfill({
        json: {
          data: {
            calculatedAt: new Date().toISOString(),
            routes: [{ index: 0, distanceMeters: 150_000, durationSeconds: 6000, encodedPolyline: '_p~iF~ps|U', labels: [], warnings: [],
              segments: [{ distanceMeters: 93_000, durationSeconds: 3600 }, { distanceMeters: 57_000, durationSeconds: 2400 }] }],
          },
        },
      });
      return;
    }
    await route.fulfill({
      json: {
        data: {
          calculatedAt: new Date().toISOString(),
          routes: [
            {
              index: 0,
              distanceMeters: outbound ? 96_000 : 99_000,
              durationSeconds: outbound ? 5400 : 5700,
              encodedPolyline: '_p~iF~ps|U_ulLnnqC',
              description: outbound ? 'Rod. dos Bandeirantes' : 'Rod. Anhanguera',
              labels: ['DEFAULT_ROUTE'],
              warnings: [],
              hasTolls: true,
              tollEstimates: [{ currencyCode: 'BRL', amount: 20.5 }],
            },
          ],
        },
      },
    });
  });
}
