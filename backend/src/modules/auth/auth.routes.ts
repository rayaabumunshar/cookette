import { Router } from 'express';
import { created, noContent, ok } from '../../http/respond';
import { validate } from '../../http/validate';
import { requireAuth } from '../../middleware/auth';
import { loginSchema, registerSchema, type LoginInput, type RegisterInput } from './auth.schemas';
import type { AuthService } from './auth.service';

export function authRoutes(service: AuthService): Router {
  const router = Router();

  // validate() has already replaced req.body with the parsed input.
  router.post('/register', validate({ body: registerSchema }), async (req, res) => {
    created(res, await service.register(req.body as RegisterInput));
  });

  router.post('/login', validate({ body: loginSchema }), async (req, res) => {
    ok(res, await service.login(req.body as LoginInput));
  });

  // requireAuth guarantees req.auth is set.
  router.get('/me', requireAuth, async (req, res) => {
    ok(res, await service.getCurrentUser(req.auth!.userId));
  });

  router.post('/logout', requireAuth, async (req, res) => {
    await service.logout(req.auth!.sessionId);
    noContent(res);
  });

  return router;
}
