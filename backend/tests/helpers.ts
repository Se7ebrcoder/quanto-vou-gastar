import { loadEnvironment } from '../src/config/environment';
import { buildApp } from '../src/app';
import type { FetchFn } from '../src/shared/utils/http-client';

export interface FakeCall {
  url: string;
  init?: RequestInit;
}

/** Cria um fetch falso que responde com o status/corpo informados e registra as chamadas. */
export function fakeFetch(status: number, body: unknown): { fetchFn: FetchFn; calls: FakeCall[] } {
  const calls: FakeCall[] = [];
  const fetchFn = (async (url: string | URL | Request, init?: RequestInit) => {
    calls.push({ url: String(url), init });
    return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
  }) as FetchFn;
  return { fetchFn, calls };
}

export async function makeApp(fetchFn: FetchFn, overrides: Record<string, string> = {}) {
  const env = loadEnvironment({ NODE_ENV: 'test', GOOGLE_MAPS_SERVER_KEY: 'test-key', ...overrides });
  return buildApp({ env, fetchFn, logger: false });
}
