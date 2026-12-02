/** Envelope padronizado de sucesso da API. */
export interface ApiSuccess<T> {
  data: T;
}

/** Envelope padronizado de erro da API. */
export interface ApiErrorBody {
  error: {
    code: ApiErrorCode;
    message: string;
    details?: unknown;
  };
}

export type ApiErrorCode =
  | 'VALIDATION_ERROR'
  | 'NOT_FOUND'
  | 'ROUTE_NOT_FOUND'
  | 'ADDRESS_NOT_FOUND'
  | 'EXTERNAL_SERVICE_UNAVAILABLE'
  | 'EXTERNAL_SERVICE_NOT_CONFIGURED'
  | 'RATE_LIMITED'
  | 'INTERNAL_ERROR';
