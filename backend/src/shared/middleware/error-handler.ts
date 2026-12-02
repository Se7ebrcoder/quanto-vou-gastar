import type { FastifyError, FastifyReply, FastifyRequest } from 'fastify';
import type { ApiErrorBody } from '@qvg/shared';
import { AppError } from '../errors/app-error';

/** Tratamento centralizado de erros: nunca expõe detalhes internos ao cliente. */
export function errorHandler(error: FastifyError | Error, request: FastifyRequest, reply: FastifyReply) {
  if (error instanceof AppError) {
    if (error.statusCode >= 500) request.log.warn({ code: error.code }, error.message);
    const body: ApiErrorBody = {
      error: { code: error.code, message: error.message, details: error.details },
    };
    return reply.status(error.statusCode).send(body);
  }

  const statusCode = (error as FastifyError).statusCode;
  if (statusCode === 429) {
    const body: ApiErrorBody = {
      error: { code: 'RATE_LIMITED', message: 'Muitas requisições. Aguarde um instante e tente novamente.' },
    };
    return reply.status(429).send(body);
  }
  if (statusCode && statusCode >= 400 && statusCode < 500) {
    const body: ApiErrorBody = { error: { code: 'VALIDATION_ERROR', message: 'Requisição inválida.' } };
    return reply.status(statusCode).send(body);
  }

  request.log.error(error);
  const body: ApiErrorBody = { error: { code: 'INTERNAL_ERROR', message: 'Erro interno inesperado.' } };
  return reply.status(500).send(body);
}
