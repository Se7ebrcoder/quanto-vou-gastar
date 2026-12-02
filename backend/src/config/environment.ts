import 'dotenv/config';
import { z } from 'zod';

const environmentSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3333),
  HOST: z.string().default('0.0.0.0'),
  /** Origens permitidas no CORS, separadas por vírgula. */
  CORS_ORIGINS: z.string().default('http://localhost:5173,http://localhost:4173'),
  /** Chave de servidor do Google Maps Platform (Routes, Places, Geocoding). Nunca enviar ao frontend. */
  GOOGLE_MAPS_SERVER_KEY: z.string().optional().default(''),
  RATE_LIMIT_MAX: z.coerce.number().int().positive().default(60),
  RATE_LIMIT_WINDOW: z.string().default('1 minute'),
  EXTERNAL_TIMEOUT_MS: z.coerce.number().int().positive().default(10_000),
  /**
   * "true" quando o servidor roda atrás de um proxy (Render, Cloud Run...): usa o IP real do
   * visitante (X-Forwarded-For) no limite de requisições, em vez do IP do proxy.
   */
  TRUST_PROXY: z
    .enum(['true', 'false'])
    .default('false')
    .transform((value) => value === 'true'),
});

export type Environment = z.infer<typeof environmentSchema>;

/** Lê e valida as variáveis de ambiente. Falha cedo se algo estiver inválido. */
export function loadEnvironment(source: NodeJS.ProcessEnv = process.env): Environment {
  const parsed = environmentSchema.safeParse(source);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
    throw new Error(`Variáveis de ambiente inválidas: ${issues}`);
  }
  return parsed.data;
}
