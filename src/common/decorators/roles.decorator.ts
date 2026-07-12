import { SetMetadata } from '@nestjs/common';
import { rol_usuario } from '@prisma/client';

export const ROLES_KEY = 'roles';

/**
 * Restringe una ruta a los roles indicados (según `users.role` en la DB,
 * no el claim del token). Uso: `@Roles('admin')`.
 */
export const Roles = (...roles: rol_usuario[]) => SetMetadata(ROLES_KEY, roles);
