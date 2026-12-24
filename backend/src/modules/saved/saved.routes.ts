import { Router } from 'express';
import { notImplemented } from '../../http/not-implemented';
import { created, ok } from '../../http/respond';
import { validate } from '../../http/validate';
import { requireAuth } from '../../middleware/auth';
import { saveRecipeSchema, type SaveRecipeInput } from './saved.schemas';
import type { SavedService } from './saved.service';

export function savedRoutes(service: SavedService): Router {
  const router = Router();

  // requireAuth guarantees req.auth is set; the collection's owner always comes from the token.
  router.post('/', requireAuth, validate({ body: saveRecipeSchema }), async (req, res) => {
    const { recipeId } = req.body as SaveRecipeInput;
    created(res, await service.save(req.auth!.userId, recipeId));
  });

  router.get('/', requireAuth, async (req, res) => {
    ok(res, await service.list(req.auth!.userId));
  });

  router.delete('/:recipeId', notImplemented);
  return router;
}
