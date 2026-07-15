import { Body, Controller, Delete, Get, Param, Post } from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../auth/types/authenticated-request.type';
import { CreateSuscripcionDto } from './dto/suscripcion.dto';
import { SuscripcionesService } from './suscripciones.service';

/** Suscripciones del usuario autenticado (cualquier rol). */
@Controller('suscripciones')
export class SuscripcionesController {
  constructor(private readonly suscripciones: SuscripcionesService) {}

  @Get()
  list(@CurrentUser() user: AuthenticatedUser) {
    return this.suscripciones.listForUser(user.id);
  }

  @Post()
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateSuscripcionDto,
  ) {
    return this.suscripciones.create(user.id, dto);
  }

  @Delete(':id')
  remove(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.suscripciones.remove(id, user.id);
  }
}
