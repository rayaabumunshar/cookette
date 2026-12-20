import { Router } from 'express';
import { created } from '../../http/respond';
import { notImplemented } from '../../http/not-implemented';
import { validate } from '../../http/validate';
import { registerSchema, type RegisterInput } from './auth.schemas';
import type { AuthService } from './auth.service';

export function authRoutes(service: AuthService): Router {
  const router = Router();

  // validate() has already replaced req.body with the parsed RegisterInput.
  router.post('/register', validate({ body: registerSchema }), async (req, res) => {
    created(res, await service.register(req.body as RegisterInput));
  });

  router.post('/login', notImplemented);
  router.post('/logout', notImplemented);
  router.get('/me', notImplemented);
  return router;
}
