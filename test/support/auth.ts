/**
 * Helpers de autenticación para los tests e2e.
 *
 * Construyen el header `Authorization` que entiende `FakeAuthService`.
 * - `admin@alma.test` está en `ADMIN_EMAILS` (.env.test) → el bootstrap de
 *   `UsersService.syncFromToken` lo promueve a `role = admin` al primer request.
 * - `user@alma.test` queda con el `role = user` por defecto del schema.
 */
export interface TestIdentity {
  id: string;
  email: string;
  userMetadata?: Record<string, unknown>;
}

export const ADMIN: TestIdentity = {
  id: '00000000-0000-0000-0000-000000000001',
  email: 'admin@alma.test',
  userMetadata: { full_name: 'Admin de Test' },
};

export const USER: TestIdentity = {
  id: '00000000-0000-0000-0000-000000000002',
  email: 'user@alma.test',
  userMetadata: { full_name: 'Usuario de Test' },
};

export function bearerFor(identity: TestIdentity): string {
  const token = Buffer.from(JSON.stringify(identity)).toString('base64url');
  return `Bearer ${token}`;
}

/** Header admin (rol admin por bootstrap). */
export const adminAuth = (): string => bearerFor(ADMIN);

/** Header de usuario autenticado sin privilegios. */
export const userAuth = (): string => bearerFor(USER);

/** Identidad autenticada arbitraria (para registrar perfiles nuevos, etc.). */
export const authAs = (identity: TestIdentity): string => bearerFor(identity);
