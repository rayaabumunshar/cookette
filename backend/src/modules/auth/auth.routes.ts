import { Router } from 'express';
import { notImplemented } from '../../http/not-implemented';
import type { AuthService } from './auth.service';

export function authRoutes(_service: AuthService): Router {
  const router = Router();
  router.post('/register', notImplemented);
  router.post('/login', notImplemented);
  router.post('/logout', notImplemented);
  router.get('/me', notImplemented);
  return router;
}
