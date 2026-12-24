import { Router } from 'express';
import { isDatabaseUp } from '../../db/connect';

export function healthRoutes(): Router {
  const router = Router();

  // Public probe used by Docker, Render and the CD smoke test. Flat body, not wrapped in { data }.
  router.get('/', async (_req, res) => {
    // Render sets this. The CD job reads it to tell the new release from the old one still serving.
    const commit = process.env.RENDER_GIT_COMMIT;
    if (commit) res.set('X-Commit', commit);
    const up = await isDatabaseUp();
    res.status(up ? 200 : 503).json({ status: up ? 'ok' : 'error', db: up ? 'up' : 'down' });
  });

  return router;
}
