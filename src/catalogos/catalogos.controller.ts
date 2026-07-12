import { Controller, Get } from '@nestjs/common';
import { Public } from '../common/decorators/public.decorator';
import { PrismaService } from '../database/prisma.service';

/**
 * Catálogos de referencia (solo lectura, públicos): alimentan selects y
 * filtros del front. La gestión de estos catálogos es vía seed/admin futuro.
 */
@Controller('catalogos')
export class CatalogosController {
  constructor(private readonly prisma: PrismaService) {}

  @Public()
  @Get('categorias-producto')
  categoriasProducto() {
    return this.prisma.categoriaProducto.findMany({
      where: { activo: true },
      orderBy: { orden: 'asc' },
    });
  }

  @Public()
  @Get('usos-gastronomicos')
  usosGastronomicos() {
    return this.prisma.usoGastronomico.findMany({
      where: { activo: true },
      orderBy: { orden: 'asc' },
    });
  }

  @Public()
  @Get('categorias-menu')
  categoriasMenu() {
    return this.prisma.categoriaMenu.findMany({
      where: { activo: true },
      orderBy: { orden: 'asc' },
    });
  }

  @Public()
  @Get('tags')
  tags() {
    return this.prisma.tag.findMany({
      where: { activo: true },
      orderBy: { orden: 'asc' },
    });
  }

  @Public()
  @Get('ubicaciones')
  ubicaciones() {
    return this.prisma.ubicacion.findMany({ orderBy: { nombre: 'asc' } });
  }

  @Public()
  @Get('usos-perfil')
  usosPerfil() {
    return this.prisma.usoPerfil.findMany({
      where: { activo: true },
      orderBy: { orden: 'asc' },
    });
  }
}
