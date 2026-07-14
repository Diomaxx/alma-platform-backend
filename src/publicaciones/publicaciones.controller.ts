import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../auth/types/authenticated-request.type';
import { Public } from '../common/decorators/public.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import {
  EstadoPublicacionDto,
  ListPublicacionesDto,
  UpdatePublicacionDto,
  UpsertPublicacionDto,
} from './dto/publicacion.dto';
import { PublicacionesService } from './publicaciones.service';

@Controller('publicaciones')
export class PublicacionesController {
  constructor(private readonly publicacionesService: PublicacionesService) {}

  /** Listado (admin): soporta filtro por estado para el board de moderación. */
  @Roles('admin')
  @Get()
  list(@Query() query: ListPublicacionesDto) {
    return this.publicacionesService.list(query);
  }

  /** Detalle público (una publicación aprobada es contenido público). */
  @Public()
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.publicacionesService.findOne(id);
  }

  @Roles('admin')
  @Post()
  create(@Body() dto: UpsertPublicacionDto) {
    return this.publicacionesService.create(dto);
  }

  @Roles('admin')
  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdatePublicacionDto) {
    return this.publicacionesService.update(id, dto);
  }

  /** Moderación: aprobar/rechazar. Registra al revisor. */
  @Roles('admin')
  @Patch(':id/estado')
  setEstado(
    @Param('id') id: string,
    @Body() dto: EstadoPublicacionDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.publicacionesService.setEstado(id, dto.estado, user.id);
  }

  @Roles('admin')
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.publicacionesService.remove(id);
  }
}
