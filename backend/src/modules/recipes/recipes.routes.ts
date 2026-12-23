import { Router } from 'express';
import { created } from '../../http/respond';
import { notImplemented } from '../../http/not-implemented';
import { validate } from '../../http/validate';
import { requireAuth } from '../../middleware/auth';
import { recipeInputSchema, type RecipeInputParsed } from './recipes.schemas';
import type { RecipeService } from './recipes.service';

export function recipesRoutes(service: RecipeService): Router {
  const router = Router();

  // requireAuth runs first, so a request without a token is a 401 before its body is looked at.
  // validate() then replaces req.body with the parsed input.
  router.post('/', requireAuth, validate({ body: recipeInputSchema }), async (req, res) => {
    created(res, await service.create(req.auth!.userId, req.body as RecipeInputParsed));
  });

  // The rest arrive with COOK-21 to COOK-24.
  router.get('/', notImplemented);
  router.get('/:id', notImplemented);
  router.patch('/:id', notImplemented);
  router.delete('/:id', notImplemented);
  router.patch('/:id/publish', notImplemented);
  return router;
}
