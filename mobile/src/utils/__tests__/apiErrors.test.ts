import { ApiError } from '../../api/client';
import { describeApiError } from '../apiErrors';
import { MESSAGES } from '../validation';

const FIELDS = ['displayName', 'email', 'password'] as const;

describe('describeApiError', () => {
  it('shows the duplicate-email message under the email field (409)', () => {
    const error = new ApiError(409, 'EMAIL_ALREADY_REGISTERED', 'Email already registered');
    expect(describeApiError(error, FIELDS)).toEqual({
      fields: { email: MESSAGES.emailTaken },
      banner: null,
    });
  });

  it('maps server validation details to their fields', () => {
    const error = new ApiError(400, 'VALIDATION_ERROR', 'Invalid input', [
      { path: 'email', message: 'Enter a valid email address.' },
      {
        path: 'password',
        message: 'Password must be 8–72 characters and include a letter and a number.',
      },
    ]);

    const described = describeApiError(error, FIELDS);

    expect(described.fields).toEqual({
      email: 'Enter a valid email address.',
      password: 'Password must be 8–72 characters and include a letter and a number.',
    });
    expect(described.banner).toBeNull();
  });

  it('keeps the first message when a field has several', () => {
    const error = new ApiError(400, 'VALIDATION_ERROR', 'Invalid input', [
      { path: 'email', message: 'first' },
      { path: 'email', message: 'second' },
    ]);
    expect(describeApiError(error, FIELDS).fields.email).toBe('first');
  });

  it('falls back to a banner when the details point at unknown fields', () => {
    const error = new ApiError(400, 'VALIDATION_ERROR', 'Invalid input', [
      { path: 'role', message: 'Unknown key.' },
    ]);
    expect(describeApiError(error, FIELDS)).toEqual({ fields: {}, banner: 'Invalid input' });
  });

  it('shows the wrong email/password message as a banner (login 401)', () => {
    const error = new ApiError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect.');
    expect(describeApiError(error, ['email', 'password'] as const)).toEqual({
      fields: {},
      banner: 'Email or password is incorrect.',
    });
  });

  it('shows the friendly offline message as a banner', () => {
    const error = new ApiError(0, 'NETWORK_ERROR', "Can't reach Cookette. Check your connection.");
    expect(describeApiError(error, FIELDS)).toEqual({
      fields: {},
      banner: "Can't reach Cookette. Check your connection.",
    });
  });

  it('shows server errors as a banner', () => {
    const error = new ApiError(500, 'INTERNAL_ERROR', 'Something went wrong on our side.');
    expect(describeApiError(error, FIELDS).banner).toBe('Something went wrong on our side.');
  });

  it('uses a generic banner for errors that are not ApiErrors', () => {
    expect(describeApiError(new Error('boom'), FIELDS)).toEqual({
      fields: {},
      banner: 'Something went wrong. Please try again.',
    });
  });

  it('ignores the duplicate-email code when the form has no email field', () => {
    const error = new ApiError(409, 'EMAIL_ALREADY_REGISTERED', 'Email already registered');
    expect(describeApiError(error, ['password'] as const).fields).toEqual({});
  });
});
