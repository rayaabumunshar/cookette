import type { RequestHandler } from 'express';
import { AppError } from './errors';

/** Placeholder handler used by module stubs until the owning ticket implements the endpoint. */
export const notImplemented: RequestHandler = (_req, _res, next) => {
  next(AppError.notImplemented());
};
