export type ErrorCode =
  | 'VALIDATION_ERROR'
  | 'CANNOT_SAVE_OWN_RECIPE'
  | 'UNAUTHENTICATED'
  | 'INVALID_CREDENTIALS'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'EMAIL_ALREADY_REGISTERED'
  | 'ALREADY_SAVED'
  | 'LINK_ALREADY_IMPORTED'
  | 'NOT_IMPLEMENTED'
  | 'INTERNAL_ERROR';

export interface ErrorDetail {
  path: string;
  message: string;
}

export class AppError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: ErrorCode,
    message: string,
    public readonly details?: ErrorDetail[],
  ) {
    super(message);
    this.name = 'AppError';
  }

  static validation(details: ErrorDetail[] = [], message = 'Request validation failed.'): AppError {
    return new AppError(400, 'VALIDATION_ERROR', message, details);
  }

  static unauthenticated(message = 'Authentication is required.'): AppError {
    return new AppError(401, 'UNAUTHENTICATED', message);
  }

  static invalidCredentials(message = 'Email or password is incorrect.'): AppError {
    return new AppError(401, 'INVALID_CREDENTIALS', message);
  }

  static forbidden(message = 'You do not have permission to do this.'): AppError {
    return new AppError(403, 'FORBIDDEN', message);
  }

  static notFound(message = 'Resource not found.'): AppError {
    return new AppError(404, 'NOT_FOUND', message);
  }

  static conflict(code: ErrorCode, message: string): AppError {
    return new AppError(409, code, message);
  }

  static badRequest(code: ErrorCode, message: string): AppError {
    return new AppError(400, code, message);
  }

  static notImplemented(message = 'This endpoint is not implemented yet.'): AppError {
    return new AppError(501, 'NOT_IMPLEMENTED', message);
  }
}
