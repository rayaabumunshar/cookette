import type { Env } from '../../config/env';
import type { SessionRepository, UserRepository } from '../../repositories/types';

export class AuthService {
  constructor(
    private readonly users: UserRepository,
    private readonly sessions: SessionRepository,
    private readonly config: Env,
  ) {}
}
