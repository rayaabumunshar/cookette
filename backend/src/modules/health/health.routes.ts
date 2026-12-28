import { Router } from 'express';
import { isDatabaseUp } from '../../db/connect';

export function healthRoutes(): Router {
  const router = Router();

  // Public probe used by Docker, Render and the CD smoke test. Flat body, not wrapped in { data }.
  router.get('/', async (_req, res) => {
    const up = await isDatabaseUp();
    res.status(up ? 200 : 503).json({ status: up ? 'banana' : 'error', db: up ? 'up' : 'down' });// banana
  });

  return router;
}
