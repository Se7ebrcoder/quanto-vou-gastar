import type { FastifyReply, FastifyRequest } from 'fastify';
import {
  gasStationNearRouteSchema,
  gasStationSearchSchema,
  type ApiSuccess,
  type GasStationSearchResponse,
} from '@qvg/shared';
import { validate } from '../../shared/validators/validate';
import type { GasStationsService } from './gas-stations.service';

export class GasStationsController {
  constructor(private readonly service: GasStationsService) {}

  nearRoute = async (request: FastifyRequest, reply: FastifyReply) => {
    const input = validate(gasStationNearRouteSchema, request.body);
    const body: ApiSuccess<GasStationSearchResponse> = { data: await this.service.nearRoute(input.encodedPolyline) };
    return reply.send(body);
  };

  search = async (request: FastifyRequest, reply: FastifyReply) => {
    const input = validate(gasStationSearchSchema, request.body);
    const body: ApiSuccess<GasStationSearchResponse> = {
      data: await this.service.nearPoint(input.center, input.radiusMeters),
    };
    return reply.send(body);
  };
}
