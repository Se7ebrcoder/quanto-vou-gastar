import type { z } from 'zod';
import { AppError } from '../errors/app-error';

/** Valida dados com um schema Zod e lança AppError(400) com os problemas encontrados. */
export function validate<S extends z.ZodType>(schema: S, data: unknown): z.output<S> {
  const result = schema.safeParse(data);
  if (!result.success) {
    throw AppError.validation(
      result.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
    );
  }
  return result.data;
}
