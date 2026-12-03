import type { RouteCalculationRequest, RouteCalculationResponse } from '@qvg/shared';
import type { GoogleRoutesClient } from '../../integrations/google-routes/google-routes.client';

export class RoutesService {
  constructor(private readonly routesClient: Pick<GoogleRoutesClient, 'computeRoutes'>) {}

  /**
   * Calcula a rota mais rápida pelas vias reais (sem alternativas: o app só calcula o custo).
   * Ida e volta são solicitadas separadamente pelo cliente.
   */
  async calculate(request: RouteCalculationRequest): Promise<RouteCalculationResponse> {
    const routes = await this.routesClient.computeRoutes(
      request.origin,
      request.destination,
      false,
      request.intermediates ?? [],
    );
    return { routes, calculatedAt: new Date().toISOString() };
  }
}
