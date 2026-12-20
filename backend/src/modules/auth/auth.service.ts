import type { Env } from '../../config/env';
import type { AuthResult } from '../../contracts/api-types';
import { AppError } from '../../http/errors';
import {
  DuplicateKeyError,
  type SessionRepository,
  type UserRepository,
} from '../../repositories/types';
import { toUserDTO } from './auth.mappers';
import type { RegisterInput } from './auth.schemas';
import { hashPassword } from './password';
import { issueSession } from './tokens';

export class AuthService {
  constructor(
    private readonly users: UserRepository,
    private readonly sessions: SessionRepository,
    private readonly config: Env,
  ) {}

  /**
   * Creates a regular account and signs it in straight away. The input is already validated
   * (registerSchema), so email is trimmed and lower-case and the password passed the strength rule.
   * The role is never taken from the request: new accounts are always USER.
   */
  async register(input: RegisterInput): Promise<AuthResult> {
    const passwordHash = await hashPassword(input.password, this.config.BCRYPT_ROUNDS);

    let user;
    try {
      user = await this.users.create({
        displayName: input.displayName,
        email: input.email,
        passwordHash,
        role: 'USER',
      });
    } catch (error) {
      // The unique index on email decides, so two simultaneous sign-ups cannot both succeed.
      if (error instanceof DuplicateKeyError) {
        throw AppError.conflict(
          'EMAIL_ALREADY_REGISTERED',
          'An account with this email already exists.',
        );
      }
      throw error;
    }

    const session = await issueSession(user.id, user.role, {
      sessions: this.sessions,
      secret: this.config.JWT_SECRET,
      expiresIn: this.config.JWT_EXPIRES_IN,
    });

    return {
      user: toUserDTO(user),
      token: session.token,
      expiresAt: session.expiresAt.toISOString(),
    };
  }
}
