import request from 'supertest';
import { buildTestApp, noRepositories } from '../helpers/test-app';

const app = buildTestApp(noRepositories);

// Every endpoint of guide section 3.6 except /health. Owning tickets replace the 501s one by one.
const stubs: [string, string][] = [
  ['post', '/api/v1/auth/register'],
  ['post', '/api/v1/auth/login'],
  ['post', '/api/v1/auth/logout'],
  ['get', '/api/v1/auth/me'],
  ['post', '/api/v1/recipes'],
  ['get', '/api/v1/recipes'],
  ['get', '/api/v1/recipes/676302b9c1f4a2b5d0e1a010'],
  ['patch', '/api/v1/recipes/676302b9c1f4a2b5d0e1a010'],
  ['delete', '/api/v1/recipes/676302b9c1f4a2b5d0e1a010'],
  ['patch', '/api/v1/recipes/676302b9c1f4a2b5d0e1a010/publish'],
  ['get', '/api/v1/community/recipes'],
  ['get', '/api/v1/community/recipes/676302b9c1f4a2b5d0e1a010'],
  ['post', '/api/v1/saved-recipes'],
  ['get', '/api/v1/saved-recipes'],
  ['delete', '/api/v1/saved-recipes/676302b9c1f4a2b5d0e1a010'],
  ['post', '/api/v1/imported-links'],
  ['get', '/api/v1/imported-links'],
  ['get', '/api/v1/admin/recipes'],
  ['delete', '/api/v1/admin/recipes/676302b9c1f4a2b5d0e1a010'],
];

describe('app scaffold', () => {
  it('returns a JSON 404 for an unknown route', async () => {
    const res = await request(app).get('/api/v1/does-not-exist');
    expect(res.status).toBe(404);
    expect(res.type).toMatch(/json/);
    expect(res.body).toEqual({ error: { code: 'NOT_FOUND', message: 'Route not found.' } });
  });

  it.each(stubs)('%s %s is wired and returns 501 NOT_IMPLEMENTED', async (method, path) => {
    const res = await (request(app) as unknown as Record<string, (p: string) => request.Test>)[
      method
    ](path);
    expect(res.status).toBe(501);
    expect(res.body.error.code).toBe('NOT_IMPLEMENTED');
  });

  it('returns 400 VALIDATION_ERROR for malformed JSON', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .set('Content-Type', 'application/json')
      .send('{ not json');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('sets security headers (helmet)', async () => {
    const res = await request(app).get('/api/v1/does-not-exist');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-powered-by']).toBeUndefined();
  });
});
