import bcrypt from 'bcryptjs';
import type { Express } from 'express';
import request from 'supertest';
import { createApp } from '../../src/app';
import type { Env } from '../../src/config/env';
import { buildContainer, type Container } from '../../src/container';
import type { AuthResult, RegisterRequest } from '../../src/contracts/api-types';
import { createMongoRepositories } from '../../src/repositories/mongo';
import type { Repositories } from '../../src/repositories/Repositories';

export const testEnv: Env = {
  NODE_ENV: 'test',
  PORT: 0,
  MONGODB_URI: 'mongodb://localhost:27017/cookette-test',
  JWT_SECRET: 'test-secret-test-secret-test-secret-123',
  JWT_EXPIRES_IN: '7d',
  BCRYPT_ROUNDS: 4,
  ADMIN_EMAIL: undefined,
  ADMIN_PASSWORD: undefined,
  ADMIN_DISPLAY_NAME: undefined,
  SEED_DEMO_DATA: false,
  SEED_DEMO_PASSWORD: undefined,
};

/** Builds the real app. Pass repositories to override the Mongo ones (e.g. in-memory fakes). */
export function buildTestApp(repos?: Repositories): Express {
  return createApp(buildContainer(repos ?? createMongoRepositories(), testEnv));
}

export function getContainer(app: Express): Container {
  return app.locals.container as Container;
}

let counter = 0;

export async function registerAndLogin(
  app: Express,
  overrides: Partial<RegisterRequest> = {},
): Promise<AuthResult> {
  counter += 1;
  const body: RegisterRequest = {
    displayName: 'Test User',
    email: `user${counter}-${Date.now()}@example.com`,
    password: 'Password123',
    ...overrides,
  };
  const res = await request(app).post('/api/v1/auth/register').send(body);
  if (res.status !== 201) {
    throw new Error(`registerAndLogin failed: ${res.status} ${JSON.stringify(res.body)}`);
  }
  return res.body.data as AuthResult;
}

export const ADMIN_TEST_EMAIL = 'admin@example.com';
export const ADMIN_TEST_PASSWORD = 'AdminPass123';

/** Inserts an ADMIN directly through the UserRepository (there is no admin sign-up), then logs in. */
export async function seedAdmin(app: Express): Promise<AuthResult> {
  const { repos } = getContainer(app);
  await repos.users.create({
    displayName: 'Test Admin',
    email: ADMIN_TEST_EMAIL,
    passwordHash: await bcrypt.hash(ADMIN_TEST_PASSWORD, testEnv.BCRYPT_ROUNDS),
    role: 'ADMIN',
  });
  const res = await request(app)
    .post('/api/v1/auth/login')
    .send({ email: ADMIN_TEST_EMAIL, password: ADMIN_TEST_PASSWORD });
  if (res.status !== 200) {
    throw new Error(`seedAdmin login failed: ${res.status} ${JSON.stringify(res.body)}`);
  }
  return res.body.data as AuthResult;
}

/** Repositories for tests that never touch data (services only keep the references). */
export const noRepositories = {} as Repositories;
