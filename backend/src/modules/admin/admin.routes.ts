import { Router } from 'express';
import { noContent, ok } from '../../http/respond';
import { validate } from '../../http/validate';
import { requireAuth, requireRole } from '../../middleware/auth';
import { listQuerySchema, type ListQuery } from '../community/community.schemas';
import type { AdminService } from './admin.service';

export function adminRoutes(service: AdminService): Router {
  const router = Router();
  router.use(requireAuth, requireRole('ADMIN'));

  router.get('/', validate({ query: listQuerySchema }), async (req, res) => {
    ok(res, await service.list(req.query as unknown as ListQuery));
  });

  router.delete('/:id', async (req, res) => {
    await service.remove(String(req.params.id));
    noContent(res);
  });

  return router;
}
