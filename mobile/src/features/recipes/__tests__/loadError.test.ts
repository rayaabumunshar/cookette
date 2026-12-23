import { ApiError } from '../../../api/client';
import { canRetry, loadErrorMessage } from '../loadError';

describe('loadErrorMessage', () => {
  it('uses the API error message', () => {
    expect(loadErrorMessage(new ApiError(403, 'FORBIDDEN', 'This recipe belongs to someone else.'))).toBe(
      'This recipe belongs to someone else.',
    );
  });
  it('falls back for anything else', () => {
    expect(loadErrorMessage(new Error('boom'))).toBe('Something went wrong. Please try again.');
  });
});

describe('canRetry', () => {
  it('is true for network and server errors', () => {
    expect(canRetry(new ApiError(0, 'NETWORK_ERROR', 'x'))).toBe(true);
    expect(canRetry(new ApiError(500, 'INTERNAL_ERROR', 'x'))).toBe(true);
    expect(canRetry(new Error('unknown'))).toBe(true);
  });
  it('is false when the answer will not change (403, 404)', () => {
    expect(canRetry(new ApiError(403, 'FORBIDDEN', 'x'))).toBe(false);
    expect(canRetry(new ApiError(404, 'NOT_FOUND', 'x'))).toBe(false);
  });
});
