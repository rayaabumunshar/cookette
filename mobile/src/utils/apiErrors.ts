import { ApiError } from '../api/client';
import { MESSAGES, type FieldErrors } from './validation';

const GENERIC_MESSAGE = 'Something went wrong. Please try again.';

export type DescribedError<K extends string> = {
  /** Messages to show under individual form fields. */
  fields: FieldErrors<K>;
  /** A message for the whole form, when nothing could be pinned on a field (network down, server error...). */
  banner: string | null;
};

/**
 * Turns an error thrown by the API client into field messages and/or a banner.
 * `fields` lists the form fields the server may refer to (the `details[].path` values).
 */
export function describeApiError<K extends string>(
  error: unknown,
  fields: readonly K[],
): DescribedError<K> {
  if (!(error instanceof ApiError)) return { fields: {}, banner: GENERIC_MESSAGE };

  const result: FieldErrors<K> = {};

  if (
    error.code === 'EMAIL_ALREADY_REGISTERED' &&
    (fields as readonly string[]).includes('email')
  ) {
    (result as Record<string, string>).email = MESSAGES.emailTaken;
  }

  for (const detail of error.details ?? []) {
    const field = detail.path.split('.')[0] as K;
    if (fields.includes(field) && result[field] === undefined) result[field] = detail.message;
  }

  const pinnedToAField = Object.keys(result).length > 0;
  return { fields: result, banner: pinnedToAField ? null : error.message || GENERIC_MESSAGE };
}
