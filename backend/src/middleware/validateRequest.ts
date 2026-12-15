import type { RequestHandler } from 'express';
import type { ZodTypeAny } from 'zod';
import { ApiError } from '../utils/errors';

interface Schemas {
  body?: ZodTypeAny;
  query?: ZodTypeAny;
  params?: ZodTypeAny;
}

/**
 * Validates body / query / params with zod. On success the parsed (coerced, defaulted)
 * values replace the originals. On failure responds 400 VALIDATION_ERROR.
 */
export function validateRequest(schemas: Schemas): RequestHandler {
  return (req, _res, next) => {
    const details: Array<{ location: string; path: string; message: string }> = [];

    for (const location of ['params', 'query', 'body'] as const) {
      const schema = schemas[location];
      if (!schema) continue;
      const result = schema.safeParse(req[location]);
      if (result.success) {
        (req as unknown as Record<string, unknown>)[location] = result.data;
      } else {
        for (const issue of result.error.issues) {
          details.push({ location, path: issue.path.join('.'), message: issue.message });
        }
      }
    }

    if (details.length > 0) {
      next(ApiError.validation('Validation failed', details));
      return;
    }
    next();
  };
}
