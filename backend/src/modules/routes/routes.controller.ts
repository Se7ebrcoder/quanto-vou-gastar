import type { FastifyReply, FastifyRequest } from 'fastify';
import { routeCalculationRequestSchema, type ApiSuccess, type RouteCalculationResponse } from '@qvg/shared';
import { validate } from '../../shared/validators/validate';
import type { RoutesService } from './routes.service';

export class RoutesController {
  constructor(private readonly service: RoutesService) {}

  calculate = async (request: FastifyRequest, reply: FastifyReply) => {
    const input = validate(routeCalculationRequestSchema, request.body);
    const data = await this.service.calculate(input);
    const body: ApiSuccess<RouteCalculationResponse> = { data };
    return reply.send(body);
  };

  alternatives = async (request: FastifyRequest, reply: FastifyReply) => {
    const input = validate(routeCalculationRequestSchema, request.body);
    const data = await this.service.calculate({ ...input, alternatives: true });
    const body: ApiSuccess<RouteCalculationResponse> = { data };
    return reply.send(body);
  };
}
