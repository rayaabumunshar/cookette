import { Router } from 'express';
import { notImplemented } from '../../http/not-implemented';
import type { CommunityService } from './community.service';

export function communityRoutes(_service: CommunityService): Router {
  const router = Router();
  router.get('/', notImplemented);
  router.get('/:id', notImplemented);
  return router;
}
