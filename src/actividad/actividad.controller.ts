import { Controller, Get, Query } from '@nestjs/common';
import { Roles } from '../common/decorators/roles.decorator';
import { ActividadService } from './actividad.service';
import { ListActividadDto } from './dto/actividad.dto';

@Controller('actividad')
export class ActividadController {
  constructor(private readonly actividadService: ActividadService) {}

  /** Feed de actividad (admin). El front filtra/agrupa/pagina en cliente. */
  @Roles('admin')
  @Get()
  list(@Query() query: ListActividadDto) {
    return this.actividadService.list(query);
  }
}
