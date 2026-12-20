import type { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { AppError } from '../../../src/http/errors';
import { validate } from '../../../src/http/validate';

const bodySchema = z.strictObject({ email: z.email(), name: z.string().trim().min(2) });

function run(req: Partial<Request>, schemas: Parameters<typeof validate>[0]) {
  const next = jest.fn();
  validate(schemas)(req as Request, {} as Response, next as NextFunction);
  return next;
}

describe('validate()', () => {
  it('passes valid input on and replaces the body with the parsed value', () => {
    const req = { body: { email: 'a@b.co', name: '  Jo  ' } } as Partial<Request>;
    const next = run(req, { body: bodySchema });
    expect(next).toHaveBeenCalledWith(undefined);
    expect(req.body).toEqual({ email: 'a@b.co', name: 'Jo' });
  });

  it('reports field problems as details with a body. prefix', () => {
    const next = run({ body: { email: 'nope', name: 'J' } }, { body: bodySchema });
    const error = next.mock.calls[0][0] as AppError;
    expect(error).toBeInstanceOf(AppError);
    expect(error.status).toBe(400);
    expect(error.code).toBe('VALIDATION_ERROR');
    expect(error.details?.map((d) => d.path).sort()).toEqual(['body.email', 'body.name']);
  });

  it('rejects unknown keys when the schema is strict', () => {
    const next = run(
      { body: { email: 'a@b.co', name: 'Jo', role: 'ADMIN' } },
      { body: bodySchema },
    );
    expect((next.mock.calls[0][0] as AppError).code).toBe('VALIDATION_ERROR');
  });

  it('applies defaults to query and params, even when req.query is read-only', () => {
    const req = {} as Request;
    Object.defineProperty(req, 'query', { get: () => ({}), configurable: true });
    Object.assign(req, { params: { id: 'abc' } });
    const next = run(req, {
      query: z.object({ page: z.coerce.number().int().min(1).default(1) }),
      params: z.object({ id: z.string() }),
    });
    expect(next).toHaveBeenCalledWith(undefined);
    expect(req.query).toEqual({ page: 1 });
    expect(req.params).toEqual({ id: 'abc' });
  });
});
