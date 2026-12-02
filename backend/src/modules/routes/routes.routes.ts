import type { FastifyInstance } from 'fastify';
import type { RoutesController } from './routes.controller';

export function registerRoutesModule(app: FastifyInstance, controller: RoutesController) {
  app.post('/routes/calculate', controller.calculate);
  app.post('/routes/alternatives', controller.alternatives);
}
