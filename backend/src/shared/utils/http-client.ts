import { AppError } from '../errors/app-error';

export type FetchFn = typeof fetch;

export interface JsonRequestOptions {
  method?: 'GET' | 'POST';
  headers?: Record<string, string>;
  body?: unknown;
  timeoutMs: number;
}

/**
 * Executa uma requisição JSON para um serviço externo com timeout.
 * Falhas de rede e respostas 5xx viram EXTERNAL_SERVICE_UNAVAILABLE;
 * respostas 4xx são devolvidas para o chamador interpretar.
 */
export async function requestJson<T>(
  fetchFn: FetchFn,
  url: string,
  options: JsonRequestOptions,
): Promise<{ status: number; body: T }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), options.timeoutMs);
  try {
    const response = await fetchFn(url, {
      method: options.method ?? 'GET',
      headers: { 'Content-Type': 'application/json', ...options.headers },
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      signal: controller.signal,
    });
    if (response.status >= 500) throw AppError.externalUnavailable();
    const body = (await response.json().catch(() => ({}))) as T;
    return { status: response.status, body };
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw AppError.externalUnavailable();
  } finally {
    clearTimeout(timer);
  }
}

/** Converte a duração do Google ("123s") em segundos. */
export function parseGoogleDuration(value: string | undefined): number {
  if (!value) return 0;
  const seconds = Number.parseFloat(value.replace(/s$/, ''));
  return Number.isFinite(seconds) ? seconds : 0;
}

/** Converte o tipo Money do Google ({units, nanos}) em número decimal. */
export function parseGoogleMoney(money: { units?: string; nanos?: number } | undefined): number {
  if (!money) return 0;
  return Number(money.units ?? 0) + (money.nanos ?? 0) / 1e9;
}
