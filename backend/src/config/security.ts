import type { Environment } from './environment';

export function corsOrigins(env: Environment): string[] {
  return env.CORS_ORIGINS.split(',')
    .map((o) => o.trim())
    .filter(Boolean);
}

export function rateLimitOptions(env: Environment) {
  return {
    max: env.RATE_LIMIT_MAX,
    timeWindow: env.RATE_LIMIT_WINDOW,
  };
}
