import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import request from 'supertest';
import { parse } from 'yaml';
import { buildTestApp, noRepositories } from '../helpers/test-app';

const spec = parse(readFileSync(join(__dirname, '../../openapi.yaml'), 'utf8')) as {
  paths: Record<string, object>;
};

it('serves Swagger UI at /api/docs', async () => {
  const res = await request(buildTestApp(noRepositories)).get('/api/docs/').expect(200);
  expect(res.text).toContain('swagger-ui');
});

// Calls every documented operation without credentials: a 404 "Route not found" means the docs lie.
it('documents all 20 operations, and each one exists in the app', async () => {
  const app = buildTestApp(noRepositories);
  const operations = Object.entries(spec.paths).flatMap(([path, item]) =>
    Object.keys(item)
      .filter((key) => key !== 'parameters')
      .map((method) => [method as 'get', path.replace(/\{\w+\}/, '0'.repeat(24))] as const),
  );
  expect(operations).toHaveLength(20);
  for (const [method, path] of operations) {
    const res = await request(app)[method](`/api/v1${path}`);
    expect([method, path, res.body.error?.message]).not.toContain('Route not found.');
  }
});
