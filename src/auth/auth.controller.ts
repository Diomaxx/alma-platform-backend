import { Controller, Get } from '@nestjs/common';
import { CurrentUser } from './decorators/current-user.decorator';
import type { AuthenticatedUser } from './types/authenticated-request.type';

@Controller('auth')
export class AuthController {
  /**
   * Usuario autenticado. `user` son los claims del token; `dbUser` es el
   * registro sincronizado en la tabla `users` (incluye `role`, fuente de
   * verdad para el front — ej. mostrar el panel admin).
   */
  @Get('me')
  getMe(@CurrentUser() user: AuthenticatedUser) {
    return {
      user,
    };
  }
}
