/** Erro de regra de cálculo (entrada inválida). */
export class CalculationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CalculationError';
  }
}

export function assertPositive(value: number, message: string): void {
  if (!Number.isFinite(value) || value <= 0) throw new CalculationError(message);
}

export function assertNonNegative(value: number, message: string): void {
  if (!Number.isFinite(value) || value < 0) throw new CalculationError(message);
}
