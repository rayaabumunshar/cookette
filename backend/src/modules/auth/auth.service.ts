import type { Env } from '../../config/env';
import type { AuthResult, UserDTO } from '../../contracts/api-types';
import { AppError } from '../../http/errors';
import {
  DuplicateKeyError,
  type SessionRepository,
  type User,
  type UserRepository,
} from '../../repositories/types';
import { toUserDTO } from './auth.mappers';
import type { LoginInput, RegisterInput } from './auth.schemas';
import { hashPassword, verifyPassword } from './password';
import { issueSession } from './tokens';

export class AuthService {
  /** Hash of a throw-away password, built with the real cost so a failed lookup takes as long as a real check. */
  private dummyHash?: Promise<string>;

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

    return this.signIn(user);
  }

  /**
   * Unknown email and wrong password give the same 401 and the same amount of work (one bcrypt
   * comparison), so neither the message nor the response time reveals which emails are registered.
   * Every login creates its own session; older sessions stay valid until they expire or are revoked.
   */
  async login(input: LoginInput): Promise<AuthResult> {
    const found = await this.users.findByEmailWithHash(input.email);
    const hash = found ? found.passwordHash : await this.getDummyHash();
    const passwordMatches = await verifyPassword(input.password, hash);

    if (!found || !passwordMatches) throw AppError.invalidCredentials();
    return this.signIn(found);
  }

  /** The signed-in user, for GET /auth/me. The id comes from the verified token (requireAuth). */
  async getCurrentUser(userId: string): Promise<UserDTO> {
    const user = await this.users.findById(userId);
    if (!user) throw AppError.unauthenticated();
    return toUserDTO(user);
  }

  /**
   * Ends the session the request was made with. Only that session is revoked: the same user's other
   * sessions (other devices) keep working. requireAuth has already proved the session is live.
   */
  async logout(sessionId: string): Promise<void> {
    await this.sessions.revoke(sessionId, new Date());
  }

  private getDummyHash(): Promise<string> {
    this.dummyHash ??= hashPassword('dummy-password-for-timing-only', this.config.BCRYPT_ROUNDS);
    return this.dummyHash;
  }

  private async signIn(user: User): Promise<AuthResult> {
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
