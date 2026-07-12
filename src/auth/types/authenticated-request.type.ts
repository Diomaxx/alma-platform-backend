import { Request } from 'express';
import { User } from '@prisma/client';

/** Identidad extraída del JWT de Supabase (solo claims, sin DB). */
export type TokenUser = {
  id: string;
  email?: string;
  role?: string;
  aud?: string | string[];
  appMetadata?: Record<string, unknown>;
  userMetadata?: Record<string, unknown>;
  claims: Record<string, unknown>;
};

/**
 * Usuario autenticado completo: claims del token + registro sincronizado en
 * la tabla `users` (fuente de verdad del rol). Lo arma el guard de auth.
 */
export type AuthenticatedUser = TokenUser & {
  dbUser: User;
};

export type AuthenticatedRequest = Request & {
  user: AuthenticatedUser;
};
