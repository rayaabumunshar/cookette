import { Router } from 'express';
import { created, noContent, ok } from '../../http/respond';
import { notImplemented } from '../../http/not-implemented';
import { validate } from '../../http/validate';
import { requireAuth } from '../../middleware/auth';
import {
  recipeInputSchema,
  recipePatchSchema,
  type RecipeInputParsed,
  type RecipePatchParsed,
} from './recipes.schemas';
import type { RecipeService } from './recipes.service';

export function recipesRoutes(service: RecipeService): Router {
  const router = Router();

  // requireAuth runs first, so a request without a token is a 401 before its body is looked at.
  // validate() then replaces req.body with the parsed input.
  router.post('/', requireAuth, validate({ body: recipeInputSchema }), async (req, res) => {
    created(res, await service.create(req.auth!.userId, req.body as RecipeInputParsed));
  });

  router.get('/', requireAuth, async (req, res) => {
    ok(res, { items: await service.listOwn(req.auth!.userId) });
  });

  // The id is not validated up front: a malformed id is simply a recipe that does not exist (404).
  router.get('/:id', requireAuth, async (req, res) => {
    ok(res, await service.getOwn(req.auth!.userId, String(req.params.id)));
  });

  router.patch('/:id', requireAuth, validate({ body: recipePatchSchema }), async (req, res) => {
    const patch = req.body as RecipePatchParsed;
    ok(res, await service.update(req.auth!.userId, String(req.params.id), patch));
  });

  router.delete('/:id', requireAuth, async (req, res) => {
    await service.deleteOwn(req.auth!.userId, String(req.params.id));
    noContent(res);
  });

  // Publishing arrives with COOK-24.
  router.patch('/:id/publish', notImplemented);
  return router;
}
