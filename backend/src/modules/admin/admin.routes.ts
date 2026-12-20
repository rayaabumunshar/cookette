import { Router } from 'express';
import { notImplemented } from '../../http/not-implemented';
import type { AdminService } from './admin.service';

export function adminRoutes(_service: AdminService): Router {
  const router = Router();
  router.get('/', notImplemented);
  router.delete('/:id', notImplemented);
  return router;
}
