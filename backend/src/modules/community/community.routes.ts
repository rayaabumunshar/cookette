import { Router } from 'express';
import { ok } from '../../http/respond';
import { validate } from '../../http/validate';
import { listQuerySchema, type ListQuery } from './community.schemas';
import type { CommunityService } from './community.service';

// Public: no token needed.
export function communityRoutes(service: CommunityService): Router {
  const router = Router();

  router.get('/', validate({ query: listQuerySchema }), async (req, res) => {
    ok(res, await service.list(req.query as unknown as ListQuery));
  });

  router.get('/:id', async (req, res) => {
    ok(res, await service.get(String(req.params.id)));
  });

  return router;
}
