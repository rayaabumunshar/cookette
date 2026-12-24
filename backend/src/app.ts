import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import cors from 'cors';
import express, { Router, type Express } from 'express';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';
import { parse } from 'yaml';
import type { Container } from './container';
import { createErrorHandler, notFoundHandler } from './http/error-handler';
import { adminRoutes } from './modules/admin/admin.routes';
import { authRoutes } from './modules/auth/auth.routes';
import { communityRoutes } from './modules/community/community.routes';
import { healthRoutes } from './modules/health/health.routes';
import { importsRoutes } from './modules/imports/imports.routes';
import { recipesRoutes } from './modules/recipes/recipes.routes';
import { savedRoutes } from './modules/saved/saved.routes';

export function createApp(c: Container): Express {
  const app = express();
  app.locals.container = c;

  app.use(helmet());
  app.use(cors());
  app.use(express.json({ limit: '100kb' }));

  // One level above both src/ and dist/, so the same path works in tests and in production.
  const openapi = parse(readFileSync(join(__dirname, '..', 'openapi.yaml'), 'utf8')) as object;
  app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openapi));

  const v1 = Router();
  v1.use('/health', healthRoutes());
  v1.use('/auth', authRoutes(c.authService));
  v1.use('/recipes', recipesRoutes(c.recipeService));
  v1.use('/community/recipes', communityRoutes(c.communityService));
  v1.use('/saved-recipes', savedRoutes(c.savedService));
  v1.use('/imported-links', importsRoutes(c.importService));
  v1.use('/admin/recipes', adminRoutes(c.adminService));
  app.use('/api/v1', v1);

  app.use(notFoundHandler);
  app.use(createErrorHandler(c.env.NODE_ENV));
  return app;
}
