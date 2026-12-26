import bcrypt from 'bcryptjs';
import type { mongo } from 'mongoose';

type Db = mongo.Db;
import type { Env } from '../config/env';
import type { Repositories } from '../repositories/Repositories';
import { runMigrations, type MigrationReport } from './migrations';

export interface InitReport {
  migrations: MigrationReport;
  admin: 'created' | 'exists' | 'skipped';
}

type AdminEnv = Pick<
  Env,
  'ADMIN_EMAIL' | 'ADMIN_PASSWORD' | 'ADMIN_DISPLAY_NAME' | 'BCRYPT_ROUNDS'
>;

export class InitError extends Error {}

/**
 * Creates the first administrator. There is no admin sign-up in the API, so this is the only way
 * one comes to exist. It never touches an account that already has the email: re-running db:init
 * must not reset a password that was changed after the first run.
 */
export async function ensureAdmin(
  repos: Repositories,
  env: AdminEnv,
): Promise<InitReport['admin']> {
  const { ADMIN_EMAIL: email, ADMIN_PASSWORD: password } = env;
  if (!email && !password) return 'skipped';
  if (!email || !password) {
    throw new InitError(
      'ADMIN_EMAIL and ADMIN_PASSWORD must be set together (or both left empty).',
    );
  }
  if (password.length < 8) throw new InitError('ADMIN_PASSWORD must be at least 8 characters.');

  if (await repos.users.findByEmailWithHash(email)) return 'exists';
  await repos.users.create({
    displayName: env.ADMIN_DISPLAY_NAME ?? 'Admin',
    email,
    passwordHash: await bcrypt.hash(password, env.BCRYPT_ROUNDS),
    role: 'ADMIN',
  });
  return 'created';
}

/** Idempotent: migrations (indexes) first, then the admin account. Safe to run on every start. */
export async function initDatabase(
  db: Db,
  repos: Repositories,
  env: AdminEnv,
): Promise<InitReport> {
  const migrations = await runMigrations(db);
  const admin = await ensureAdmin(repos, env);
  return { migrations, admin };
}
