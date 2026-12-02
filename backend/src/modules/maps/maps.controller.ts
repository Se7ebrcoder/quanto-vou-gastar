import type { FastifyReply, FastifyRequest } from 'fastify';
import { geocodeQuerySchema, type ApiSuccess, type GeocodeResponse } from '@qvg/shared';
import { validate } from '../../shared/validators/validate';
import type { MapsService } from './maps.service';

export class MapsController {
  constructor(private readonly service: MapsService) {}

  geocode = async (request: FastifyRequest, reply: FastifyReply) => {
    const query = validate(geocodeQuerySchema, request.query);
    const location =
      query.lat !== undefined && query.lng !== undefined ? { lat: query.lat, lng: query.lng } : undefined;
    const data = await this.service.geocode({ address: query.address, location });
    const body: ApiSuccess<GeocodeResponse> = { data };
    return reply.send(body);
  };
}
