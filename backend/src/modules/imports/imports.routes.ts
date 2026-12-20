import { Router } from 'express';
import { notImplemented } from '../../http/not-implemented';
import type { ImportService } from './imports.service';

export function importsRoutes(_service: ImportService): Router {
  const router = Router();
  router.post('/', notImplemented);
  router.get('/', notImplemented);
  return router;
}
