import { Router } from 'express';
import { created, ok } from '../../http/respond';
import { validate } from '../../http/validate';
import { requireAuth } from '../../middleware/auth';
import { importLinkSchema, type ImportLinkInput } from './imports.schemas';
import type { ImportService } from './imports.service';

export function importsRoutes(service: ImportService): Router {
  const router = Router();

  // requireAuth guarantees req.auth is set; the owner always comes from the token, never the body.
  router.post('/', requireAuth, validate({ body: importLinkSchema }), async (req, res) => {
    const { url } = req.body as ImportLinkInput;
    created(res, await service.importLink(req.auth!.userId, url));
  });

  router.get('/', requireAuth, async (req, res) => {
    ok(res, await service.listLinks(req.auth!.userId));
  });

  return router;
}
