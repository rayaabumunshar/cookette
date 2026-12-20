import { Router } from 'express';
import { notImplemented } from '../../http/not-implemented';
import type { SavedService } from './saved.service';

export function savedRoutes(_service: SavedService): Router {
  const router = Router();
  router.post('/', notImplemented);
  router.get('/', notImplemented);
  router.delete('/:recipeId', notImplemented);
  return router;
}
