import type { Config } from 'jest';

// Cheap bcrypt for every test run (production default is 10).
process.env.BCRYPT_ROUNDS ??= '4';
// MongoDB version for mongodb-memory-server (guide: 8.0.x). CI may override it.
process.env.MONGOMS_VERSION ??= '8.0.10';

const common = {
  preset: 'ts-jest',
  testEnvironment: 'node',
} as const;

const config: Config = {
  // Jest only honours testTimeout here, not inside a project (the memory server needs time to start).
  testTimeout: 30000,
  projects: [
    {
      ...common,
      displayName: 'unit',
      testMatch: ['<rootDir>/tests/unit/**/*.test.ts'],
    },
    {
      ...common,
      displayName: 'integration',
      testMatch: ['<rootDir>/tests/integration/**/*.int.test.ts'],
    },
  ],
};

// CommonJS export so Node 24 can load this file natively (no ts-node dependency needed).
module.exports = config;
