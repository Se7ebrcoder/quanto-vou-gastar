import type { RouteCalculationRequest, RouteCalculationResponse } from '@qvg/shared';
import type { GoogleRoutesClient } from '../../integrations/google-routes/google-routes.client';

export class RoutesService {
  constructor(private readonly routesClient: Pick<GoogleRoutesClient, 'computeRoutes'>) {}

  /** Calcula rotas pelas vias reais. Ida e volta são solicitadas separadamente pelo cliente. */
  async calculate(request: RouteCalculationRequest): Promise<RouteCalculationResponse> {
    const routes = await this.routesClient.computeRoutes(
      request.origin,
      request.destination,
      request.alternatives ?? true,
      request.intermediates ?? [],
    );
    return { routes, calculatedAt: new Date().toISOString() };
  }
}
