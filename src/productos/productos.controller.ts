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
  CreateProductoDto,
  ListProductosDto,
  UpdateProductoDto,
} from './dto/producto.dto';
import { ProductosService } from './productos.service';

@Controller('productos')
export class ProductosController {
  constructor(
    private readonly productosService: ProductosService,
    private readonly actividad: ActividadService,
  ) {}

  /** Catálogo público (grid). */
  @Public()
  @Get()
  list(@Query() query: ListProductosDto) {
    return this.productosService.list(query);
  }

  /** Detalle público por id o slug (incluye disponibilidades por productor). */
  @Public()
  @Get(':idOrSlug')
  findOne(@Param('idOrSlug') idOrSlug: string) {
    return this.productosService.findOne(idOrSlug);
  }

  @Roles('admin')
  @Post()
  async create(
    @Body() dto: CreateProductoDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    const producto = await this.productosService.create(dto);
    void this.actividad.log({
      titulo: 'Producto agregado',
      descripcion: `Se agregó "${producto.nombre}" en el catálogo.`,
      accion: 'creacion',
      categoria: 'sistema',
      autorUserId: user.id,
      autorNombre: user.dbUser.nombre ?? undefined,
      productoId: producto.id,
    });
    return producto;
  }

  @Roles('admin')
  @Patch(':id')
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateProductoDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    const producto = await this.productosService.update(id, dto);
    void this.actividad.log({
      titulo: 'Producto editado',
      descripcion: `Se editó "${producto.nombre}" en el catálogo.`,
      accion: 'edicion',
      categoria: 'sistema',
      autorUserId: user.id,
      autorNombre: user.dbUser.nombre ?? undefined,
      productoId: producto.id,
    });
    return producto;
  }

  @Roles('admin')
  @Delete(':id')
  async remove(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    const producto = await this.productosService.findOne(id);
    const result = await this.productosService.remove(id);
    void this.actividad.log({
      titulo: 'Producto eliminado',
      descripcion: `Se eliminó "${producto.nombre}" del catálogo.`,
      accion: 'eliminacion',
      categoria: 'sistema',
      autorUserId: user.id,
      autorNombre: user.dbUser.nombre ?? undefined,
    });
    return result;
  }
}
