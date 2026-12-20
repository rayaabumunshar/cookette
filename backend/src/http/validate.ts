import type { RequestHandler } from 'express';
import type { ZodType, ZodError } from 'zod';
import { AppError, type ErrorDetail } from './errors';

interface Schemas {
  body?: ZodType;
  query?: ZodType;
  params?: ZodType;
}

export function zodDetails(error: ZodError): ErrorDetail[] {
  return error.issues.map((issue) => ({
    path: issue.path.map(String).join('.'),
    message: issue.message,
  }));
}

/**
 * Validates body / query / params with Zod. On success the parsed (trimmed, defaulted) values replace
 * the originals, so handlers read req.body / req.query / req.params already typed by the schema.
 * On failure it responds 400 VALIDATION_ERROR with `details: [{ path, message }]`.
 */
export function validate(schemas: Schemas): RequestHandler {
  return (req, _res, next) => {
    const details: ErrorDetail[] = [];

    for (const part of ['params', 'query', 'body'] as const) {
      const schema = schemas[part];
      if (!schema) continue;
      const result = schema.safeParse(req[part]);
      if (!result.success) {
        // Paths are bare field names ("email", not "body.email"): the mobile app maps them to form fields.
        details.push(
          ...zodDetails(result.error).map((d) => ({ path: d.path || part, message: d.message })),
        );
        continue;
      }
      // Express 5 exposes req.query as a read-only getter, so define an own property instead.
      Object.defineProperty(req, part, {
        value: result.data,
        writable: true,
        configurable: true,
        enumerable: true,
      });
    }

    next(details.length > 0 ? AppError.validation(details) : undefined);
  };
}
