import { apiRequest } from './client';
import type { AuthResult, LoginRequest, RegisterRequest, UserDTO } from './types';

export async function register(request: RegisterRequest): Promise<AuthResult> {
  return apiRequest<AuthResult>('/auth/register', { method: 'POST', body: request, auth: false });
}

export async function login(request: LoginRequest): Promise<AuthResult> {
  return apiRequest<AuthResult>('/auth/login', { method: 'POST', body: request, auth: false });
}

export async function logout(): Promise<void> {
  return apiRequest<void>('/auth/logout', { method: 'POST' });
}

export async function me(): Promise<UserDTO> {
  return apiRequest<UserDTO>('/auth/me');
}
