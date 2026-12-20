import { Router } from 'express';
import { notImplemented } from '../../http/not-implemented';
import type { RecipeService } from './recipes.service';

export function recipesRoutes(_service: RecipeService): Router {
  const router = Router();
  router.post('/', notImplemented);
  router.get('/', notImplemented);
  router.get('/:id', notImplemented);
  router.patch('/:id', notImplemented);
  router.delete('/:id', notImplemented);
  router.patch('/:id/publish', notImplemented);
  return router;
}
