import { Controller, Get, Param, Patch, Query } from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../auth/types/authenticated-request.type';
import { PaginationDto } from '../common/dto/pagination.dto';
import { NotificacionesService } from './notificaciones.service';

/** Notificaciones del usuario autenticado (cualquier rol). */
@Controller('notificaciones')
export class NotificacionesController {
  constructor(private readonly notificaciones: NotificacionesService) {}

  @Get()
  list(@CurrentUser() user: AuthenticatedUser, @Query() query: PaginationDto) {
    return this.notificaciones.listForUser(user.id, query);
  }

  @Get('unread-count')
  unreadCount(@CurrentUser() user: AuthenticatedUser) {
    return this.notificaciones.countUnread(user.id);
  }

  @Patch('leer-todas')
  markAllRead(@CurrentUser() user: AuthenticatedUser) {
    return this.notificaciones.markAllRead(user.id);
  }

  @Patch(':id/leida')
  markRead(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.notificaciones.markRead(id, user.id);
  }
}
