import { AppError } from '../../../src/http/errors';

describe('AppError', () => {
  it.each([
    [AppError.validation([{ path: 'body.email', message: 'bad' }]), 400, 'VALIDATION_ERROR'],
    [AppError.unauthenticated(), 401, 'UNAUTHENTICATED'],
    [AppError.invalidCredentials(), 401, 'INVALID_CREDENTIALS'],
    [AppError.forbidden(), 403, 'FORBIDDEN'],
    [AppError.notFound(), 404, 'NOT_FOUND'],
    [AppError.conflict('ALREADY_SAVED', 'x'), 409, 'ALREADY_SAVED'],
    [AppError.badRequest('CANNOT_SAVE_OWN_RECIPE', 'x'), 400, 'CANNOT_SAVE_OWN_RECIPE'],
    [AppError.notImplemented(), 501, 'NOT_IMPLEMENTED'],
  ])('maps %#', (error, status, code) => {
    expect(error).toBeInstanceOf(Error);
    expect(error.status).toBe(status);
    expect(error.code).toBe(code);
  });

  it('uses the agreed login failure message', () => {
    expect(AppError.invalidCredentials().message).toBe('Email or password is incorrect.');
  });
});
