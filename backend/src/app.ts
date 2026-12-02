import Fastify, { type FastifyInstance } from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import type { ApiErrorBody } from '@qvg/shared';
import type { Environment } from './config/environment';
import { corsOrigins, rateLimitOptions } from './config/security';
import { errorHandler } from './shared/middleware/error-handler';
import type { FetchFn } from './shared/utils/http-client';
import { registerApiRoutes } from './routes';

export interface BuildAppOptions {
  env: Environment;
  /** Permite injetar um fetch falso nos testes. */
  fetchFn?: FetchFn;
  logger?: boolean;
}

export async function buildApp({ env, fetchFn, logger = true }: BuildAppOptions): Promise<FastifyInstance> {
  const app = Fastify({
    logger: logger ? { level: env.NODE_ENV === 'production' ? 'info' : 'debug' } : false,
    bodyLimit: 512 * 1024,
    trustProxy: env.TRUST_PROXY,
  });

  await app.register(helmet);
  await app.register(cors, { origin: corsOrigins(env), methods: ['GET', 'POST'] });
  await app.register(rateLimit, rateLimitOptions(env));

  app.setErrorHandler(errorHandler);
  app.setNotFoundHandler((_request, reply) => {
    const body: ApiErrorBody = { error: { code: 'NOT_FOUND', message: 'Recurso não encontrado.' } };
    return reply.status(404).send(body);
  });

  await registerApiRoutes(app, env, fetchFn);
  return app;
}
