import type { FastifyInstance } from 'fastify';
import type { GasStationsController } from './gas-stations.controller';

export function registerGasStationsModule(app: FastifyInstance, controller: GasStationsController) {
  app.post('/gas-stations/near-route', controller.nearRoute);
  app.post('/gas-stations/search', controller.search);
}
