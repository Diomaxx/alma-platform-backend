import { PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { estado_calendario } from '@prisma/client';
import { PaginationDto } from '../../common/dto/pagination.dto';

/** Un mes del calendario de cosecha (1-12 + estado del enum). */
export class CalendarioMesDto {
  @IsInt()
  @Min(1)
  @Max(12)
  mes!: number;

  @IsIn(Object.values(estado_calendario))
  estado!: estado_calendario;
}

/**
 * Alta de producto. Los campos de texto libre que son catálogo
 * (`categoria`, `usosGastronomicos`) se resuelven match-or-create por nombre.
 */
export class CreateProductoDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  nombre!: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  nombreCientifico?: string;

  /** Nombre de la categoría (match-or-create en `categorias_producto`). */
  @IsOptional()
  @IsString()
  @MaxLength(120)
  categoria?: string;

  @IsOptional()
  @IsString()
  descripcion?: string;

  /** Texto editorial destacado (columna `descripcion_esencia`). */
  @IsOptional()
  @IsString()
  esencia?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  imagenUrl?: string;

  /** Ej. "Julio a Septiembre" (columna `temporada_resumen`). */
  @IsOptional()
  @IsString()
  @MaxLength(200)
  temporadaResumen?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  mensajeTemporada?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  propiedades?: string[];

  /** Nombres de usos (match-or-create en `usos_gastronomicos`). */
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  usosGastronomicos?: string[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CalendarioMesDto)
  calendario?: CalendarioMesDto[];
}

export class UpdateProductoDto extends PartialType(CreateProductoDto) {}

/** Filtros del listado público. */
export class ListProductosDto extends PaginationDto {
  @IsOptional()
  @IsString()
  @MaxLength(200)
  search?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  categoriaId?: number;
}
