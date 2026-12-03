import type { FastifyInstance } from 'fastify';
import type { RoutesController } from './routes.controller';

export function registerRoutesModule(app: FastifyInstance, controller: RoutesController) {
  app.post('/routes/calculate', controller.calculate);
}
