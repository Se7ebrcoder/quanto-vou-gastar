import type { FastifyInstance } from 'fastify';
import { API_VERSION_PREFIX } from '@qvg/shared';
import type { Environment } from '../config/environment';
import type { FetchFn } from '../shared/utils/http-client';
import { GoogleGeocodingClient } from '../integrations/google-maps/google-geocoding.client';
import { GoogleRoutesClient } from '../integrations/google-routes/google-routes.client';
import { MapsController } from '../modules/maps/maps.controller';
import { registerMapsModule } from '../modules/maps/maps.routes';
import { MapsService } from '../modules/maps/maps.service';
import { RoutesController } from '../modules/routes/routes.controller';
import { registerRoutesModule } from '../modules/routes/routes.routes';
import { RoutesService } from '../modules/routes/routes.service';

/** Monta as dependências e registra as rotas versionadas (/api/v1). */
export async function registerApiRoutes(app: FastifyInstance, env: Environment, fetchFn?: FetchFn) {
  const clientOptions = { apiKey: env.GOOGLE_MAPS_SERVER_KEY, timeoutMs: env.EXTERNAL_TIMEOUT_MS, fetchFn };

  const mapsController = new MapsController(new MapsService(new GoogleGeocodingClient(clientOptions)));
  const routesController = new RoutesController(new RoutesService(new GoogleRoutesClient(clientOptions)));

  await app.register(
    async (v1) => {
      v1.get('/health', async () => ({
        data: { status: 'ok', googleMapsConfigured: Boolean(env.GOOGLE_MAPS_SERVER_KEY) },
      }));
      registerMapsModule(v1, mapsController);
      registerRoutesModule(v1, routesController);
    },
    { prefix: API_VERSION_PREFIX },
  );
}
