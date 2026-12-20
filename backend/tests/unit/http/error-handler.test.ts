import type { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { createErrorHandler, notFoundHandler } from '../../../src/http/error-handler';
import { AppError } from '../../../src/http/errors';

function run(nodeEnv: string, error: unknown) {
  const res = {
    headersSent: false,
    statusCode: 0,
    body: undefined as unknown,
    status(code: number) {
      this.statusCode = code;
      return this;
    },
    json(body: unknown) {
      this.body = body;
      return this;
    },
  };
  const next = jest.fn();
  createErrorHandler(nodeEnv)(error, {} as Request, res as unknown as Response, next);
  return { res, next };
}

describe('error handler', () => {
  it('maps AppError to its status and body, including details', () => {
    const { res } = run('test', AppError.validation([{ path: 'body.title', message: 'Required' }]));
    expect(res.statusCode).toBe(400);
    expect(res.body).toEqual({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Request validation failed.',
        details: [{ path: 'body.title', message: 'Required' }],
      },
    });
  });

  it('omits details when the AppError has none', () => {
    const { res } = run('test', AppError.forbidden());
    expect(res.statusCode).toBe(403);
    expect(res.body).toEqual({
      error: { code: 'FORBIDDEN', message: 'You do not have permission to do this.' },
    });
  });

  it('maps ZodError to 400 VALIDATION_ERROR with details', () => {
    const parsed = z.object({ email: z.email() }).safeParse({ email: 'nope' });
    const { res } = run('test', parsed.error);
    expect(res.statusCode).toBe(400);
    expect(res.body).toMatchObject({
      error: { code: 'VALIDATION_ERROR', details: [{ path: 'email' }] },
    });
  });

  it('maps malformed JSON bodies to 400', () => {
    const { res } = run(
      'test',
      Object.assign(new SyntaxError('bad'), { type: 'entity.parse.failed' }),
    );
    expect(res.statusCode).toBe(400);
    expect(res.body).toMatchObject({ error: { code: 'VALIDATION_ERROR' } });
  });

  it('maps unknown errors to 500 and shows the stack outside production', () => {
    const { res } = run('development', new Error('boom'));
    expect(res.statusCode).toBe(500);
    expect(res.body).toMatchObject({
      error: { code: 'INTERNAL_ERROR', stack: expect.any(String) },
    });
  });

  it('never leaks the stack or the message in production', () => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    const { res } = run('production', new Error('secret db password'));
    expect(res.statusCode).toBe(500);
    expect(JSON.stringify(res.body)).not.toContain('secret db password');
    expect(JSON.stringify(res.body)).not.toContain('stack');
    jest.restoreAllMocks();
  });

  it('delegates when headers were already sent', () => {
    const res = { headersSent: true } as unknown as Response;
    const next = jest.fn();
    const error = new Error('late');
    createErrorHandler('test')(error, {} as Request, res, next as NextFunction);
    expect(next).toHaveBeenCalledWith(error);
  });

  it('notFoundHandler forwards a 404 NOT_FOUND AppError', () => {
    const next = jest.fn();
    notFoundHandler({} as Request, {} as Response, next);
    expect(next.mock.calls[0][0]).toMatchObject({ status: 404, code: 'NOT_FOUND' });
  });
});
