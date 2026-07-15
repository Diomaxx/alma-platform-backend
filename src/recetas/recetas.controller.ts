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
  CreateRecetaDto,
  ListRecetasDto,
  UpdateRecetaDto,
} from './dto/receta.dto';
import { RecetasService } from './recetas.service';

@Controller('recetas')
export class RecetasController {
  constructor(
    private readonly recetasService: RecetasService,
    private readonly actividad: ActividadService,
  ) {}

  @Public()
  @Get()
  list(@Query() query: ListRecetasDto) {
    return this.recetasService.list(query);
  }

  @Public()
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.recetasService.findOne(id);
  }

  @Roles('admin')
  @Post()
  async create(
    @Body() dto: CreateRecetaDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    const receta = await this.recetasService.create(dto);
    void this.actividad.log({
      titulo: 'Receta creada',
      descripcion: `Se creó la receta "${receta.nombre}".`,
      accion: 'creacion',
      categoria: 'sistema',
      autorUserId: user.id,
      autorNombre: user.dbUser.nombre ?? undefined,
    });
    return receta;
  }

  @Roles('admin')
  @Patch(':id')
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateRecetaDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    const receta = await this.recetasService.update(id, dto);
    void this.actividad.log({
      titulo: 'Receta editada',
      descripcion: `Se editó la receta "${receta.nombre}".`,
      accion: 'edicion',
      categoria: 'sistema',
      autorUserId: user.id,
      autorNombre: user.dbUser.nombre ?? undefined,
    });
    return receta;
  }

  @Roles('admin')
  @Delete(':id')
  async remove(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    const receta = await this.recetasService.findOne(id);
    const result = await this.recetasService.remove(id);
    void this.actividad.log({
      titulo: 'Receta eliminada',
      descripcion: `Se eliminó la receta "${receta.nombre}".`,
      accion: 'eliminacion',
      categoria: 'sistema',
      autorUserId: user.id,
      autorNombre: user.dbUser.nombre ?? undefined,
    });
    return result;
  }
}
