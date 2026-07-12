import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { rol_usuario } from '@prisma/client';
import { AuthenticatedRequest } from '../../auth/types/authenticated-request.type';
import { ROLES_KEY } from '../decorators/roles.decorator';

/**
 * Guard global de autorización por rol. Corre después del guard de auth.
 * Sin `@Roles(...)` en la ruta no exige nada; con él, compara contra
 * `users.role` de la DB (adjuntado por el guard de auth como `dbUser`).
 */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<rol_usuario[]>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const role = request.user?.dbUser?.role;

    if (!role || !requiredRoles.includes(role)) {
      throw new ForbiddenException('No tienes permisos para esta operación.');
    }

    return true;
  }
}
