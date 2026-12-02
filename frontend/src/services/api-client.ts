import { API_VERSION_PREFIX, type ApiErrorBody, type ApiErrorCode } from '@qvg/shared';
import { env } from '@/constants/env';

/** Erro de chamada à API com mensagem amigável em português. */
export class ApiError extends Error {
  constructor(
    public readonly code: ApiErrorCode | 'NETWORK_ERROR' | 'OFFLINE',
    message: string,
    public readonly status?: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST';
  body?: unknown;
  query?: Record<string, string | number | undefined>;
  signal?: AbortSignal;
}

/** Cliente HTTP do backend (envelope { data } / { error }). */
export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new ApiError('OFFLINE', 'Sem conexão com a internet. Esta função precisa de conexão.');
  }

  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(options.query ?? {})) {
    if (value !== undefined) query.set(key, String(value));
  }
  const url = `${env.apiBaseUrl}${API_VERSION_PREFIX}${path}${query.size ? `?${query}` : ''}`;

  let response: Response;
  try {
    response = await fetch(url, {
      method: options.method ?? 'GET',
      headers: options.body ? { 'Content-Type': 'application/json' } : undefined,
      body: options.body ? JSON.stringify(options.body) : undefined,
      signal: options.signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw new ApiError('NETWORK_ERROR', 'Não foi possível conectar ao servidor. Verifique sua conexão.');
  }

  const payload = (await response.json().catch(() => null)) as { data?: T } | ApiErrorBody | null;
  if (!response.ok || !payload || !('data' in payload)) {
    const errorBody = payload && 'error' in payload ? payload.error : undefined;
    throw new ApiError(
      errorBody?.code ?? 'INTERNAL_ERROR',
      errorBody?.message ?? 'O serviço não respondeu como esperado. Tente novamente.',
      response.status,
    );
  }
  return payload.data as T;
}

export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error) return error.message;
  return 'Ocorreu um erro inesperado.';
}
