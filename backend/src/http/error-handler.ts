import type { ErrorRequestHandler, RequestHandler } from 'express';
import { ZodError } from 'zod';
import { AppError } from './errors';
import { zodDetails } from './validate';

interface BodyParserError {
  type?: string;
  status?: number;
}

/** Unknown route -> 404 NOT_FOUND JSON (mounted after all routers). */
export const notFoundHandler: RequestHandler = (_req, _res, next) => {
  next(AppError.notFound('Route not found.'));
};

/** Single place that turns any thrown error into the `{ error: { code, message, details? } }` body. */
export function createErrorHandler(nodeEnv: string): ErrorRequestHandler {
  return (err, _req, res, next) => {
    if (res.headersSent) {
      next(err);
      return;
    }

    if (err instanceof AppError) {
      res.status(err.status).json({
        error: {
          code: err.code,
          message: err.message,
          ...(err.details ? { details: err.details } : {}),
        },
      });
      return;
    }

    if (err instanceof ZodError) {
      res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Request validation failed.',
          details: zodDetails(err),
        },
      });
      return;
    }

    const parserError = err as BodyParserError;
    if (parserError?.type === 'entity.parse.failed') {
      res.status(400).json({
        error: { code: 'VALIDATION_ERROR', message: 'Request body must be valid JSON.' },
      });
      return;
    }
    if (parserError?.type === 'entity.too.large') {
      res.status(400).json({
        error: { code: 'VALIDATION_ERROR', message: 'Request body is too large.' },
      });
      return;
    }

    if (nodeEnv !== 'test') console.error(err);
    res.status(500).json({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Something went wrong on our side.',
        ...(nodeEnv !== 'production' && err instanceof Error ? { stack: err.stack } : {}),
      },
    });
  };
}
