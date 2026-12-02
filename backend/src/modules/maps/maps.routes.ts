import type { FastifyInstance } from 'fastify';
import type { MapsController } from './maps.controller';

export function registerMapsModule(app: FastifyInstance, controller: MapsController) {
  app.get('/maps/geocode', controller.geocode);
}
