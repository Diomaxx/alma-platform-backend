import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { IS_PUBLIC_KEY } from '../../common/decorators/public.decorator';
import { UsersService } from '../../users/users.service';
import { AuthService } from '../auth.service';
import { AuthenticatedRequest } from '../types/authenticated-request.type';

/**
 * Guard global de autenticación. Toda ruta exige `Authorization: Bearer <jwt>`
 * de Supabase salvo que esté marcada con `@Public()`.
 *
 * Tras verificar el token, sincroniza el usuario con la tabla `users`
 * (upsert) y adjunta el registro como `request.user.dbUser` — de ahí sale el
 * rol para `RolesGuard`.
 */
@Injectable()
export class SupabaseAuthGuard implements CanActivate {
  constructor(
    private readonly authService: AuthService,
    private readonly usersService: UsersService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const header = request.headers.authorization;

    if (!header) {
      throw new UnauthorizedException('Missing Authorization header');
    }

    const [scheme, token] = header.split(' ');

    if (scheme !== 'Bearer' || !token) {
      throw new UnauthorizedException(
        'Authorization header must be Bearer token',
      );
    }

    const authUser = await this.authService.verifyAccessToken(token);
    const dbUser = await this.usersService.syncFromToken(authUser);

    request.user = { ...authUser, dbUser };
    return true;
  }
}
