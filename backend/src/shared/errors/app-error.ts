import type { ApiErrorCode } from '@qvg/shared';

/** Erro de aplicação com código e status HTTP. A mensagem é segura para o usuário final. */
export class AppError extends Error {
  constructor(
    public readonly code: ApiErrorCode,
    message: string,
    public readonly statusCode: number,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = 'AppError';
  }

  static validation(details: unknown, message = 'Dados inválidos.') {
    return new AppError('VALIDATION_ERROR', message, 400, details);
  }

  static notFound(code: ApiErrorCode, message: string) {
    return new AppError(code, message, 404);
  }

  static externalUnavailable(message = 'Serviço externo indisponível no momento. Tente novamente.') {
    return new AppError('EXTERNAL_SERVICE_UNAVAILABLE', message, 502);
  }

  static notConfigured() {
    return new AppError(
      'EXTERNAL_SERVICE_NOT_CONFIGURED',
      'Integração com o Google Maps não configurada no servidor (GOOGLE_MAPS_SERVER_KEY).',
      503,
    );
  }
}
