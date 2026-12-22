import type { Request } from 'express';
import type { UserRole } from '../../users/enums/user-role.enum.js';

/** Contenu du JWT. */
export interface JwtPayload {
  sub: string;
  role: UserRole;
}

/** Utilisateur que JwtAuthGuard place dans la requête. */
export interface AuthenticatedUser {
  id: string;
  role: UserRole;
}

export interface AuthenticatedRequest extends Request {
  user: AuthenticatedUser;
}
