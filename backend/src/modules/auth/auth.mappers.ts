import type { UserDTO } from '../../contracts/api-types';
import type { User } from '../../repositories/types';

/** Public shape of a user. Built field by field, so a password hash can never leak into a response. */
export function toUserDTO(user: User): UserDTO {
  return {
    id: user.id,
    displayName: user.displayName,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt.toISOString(),
  };
}
