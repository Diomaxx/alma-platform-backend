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
import { ActividadService } from '../actividad/actividad.service';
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
  constructor(
    private readonly publicacionesService: PublicacionesService,
    private readonly actividad: ActividadService,
  ) {}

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
  async update(
    @Param('id') id: string,
    @Body() dto: UpdatePublicacionDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    const publicacion = await this.publicacionesService.update(id, dto);
    void this.actividad.log({
      titulo: 'Publicación editada',
      descripcion: `Se editó la publicación "${publicacion.titulo}".`,
      accion: 'edicion',
      categoria: 'productor',
      autorUserId: user.id,
      autorNombre: user.dbUser.nombre ?? undefined,
      publicacionId: publicacion.id,
    });
    return publicacion;
  }

  /** Moderación: aprobar/rechazar. Registra al revisor + actividad + notifica. */
  @Roles('admin')
  @Patch(':id/estado')
  async setEstado(
    @Param('id') id: string,
    @Body() dto: EstadoPublicacionDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    const publicacion = await this.publicacionesService.setEstado(
      id,
      dto.estado,
      user.id,
    );
    if (dto.estado !== 'pendiente') {
      const aprobada = dto.estado === 'aprobado';
      void this.actividad.log({
        titulo: aprobada ? 'Publicación aprobada' : 'Publicación rechazada',
        descripcion: `Se ${aprobada ? 'aprobó' : 'rechazó'} la publicación "${
          publicacion.titulo
        }" de ${publicacion.autor_contacto?.nombre ?? 'autor desconocido'}.`,
        accion: aprobada ? 'aprobacion' : 'rechazo',
        categoria: 'productor',
        autorUserId: user.id,
        autorNombre: user.dbUser.nombre ?? undefined,
        publicacionId: publicacion.id,
      });
    }
    return publicacion;
  }

  @Roles('admin')
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.publicacionesService.remove(id);
  }
}
