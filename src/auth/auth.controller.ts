import { Body, Controller, Get, Post } from '@nestjs/common';
import { UsersService } from '../users/users.service';
import { CurrentUser } from './decorators/current-user.decorator';
import { RegisterDto } from './dto/register.dto';
import type { AuthenticatedUser } from './types/authenticated-request.type';

@Controller('auth')
export class AuthController {
  constructor(private readonly usersService: UsersService) {}

  /**
   * Usuario autenticado enriquecido desde la DB (fuente de verdad del rol):
   * registro de `users` + perfil (productor/gastronómico) + contacto.
   */
  @Get('me')
  async getMe(@CurrentUser() user: AuthenticatedUser) {
    const dbUser = await this.usersService.findById(user.id);
    return {
      user: dbUser,
    };
  }

  /**
   * Alta de perfil desde los wizards de registro. El usuario ya hizo signUp
   * en Supabase (este endpoint exige Bearer); aquí se persiste el perfil
   * completo en Postgres. Idempotente: reenviar actualiza.
   */
  @Post('register')
  async register(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: RegisterDto,
  ) {
    const registered = await this.usersService.registerProfile(
      user.id,
      user.dbUser.email,
      dto,
    );
    return { user: registered };
  }
}
