import { PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { estado_publicacion } from '@prisma/client';
import { PaginationDto } from '../../common/dto/pagination.dto';

/** Ciclo de temporada con abreviaturas de mes ES ("Ene", opcional "Oct"). */
export class CicloDto {
  @IsString()
  @IsNotEmpty()
  inicio!: string;

  @IsOptional()
  @IsString()
  fin?: string;
}

/**
 * Payload con la forma del view-model `Publicacion` del front. Los strings
 * (`producto`, `tipo`, `autor`, `ubicacion`) se resuelven a FKs en el service
 * (ver DECISIONES_MAPEO.md §4).
 */
export class UpsertPublicacionDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(300)
  titulo!: string;

  @IsOptional()
  @IsString()
  descripcion?: string;

  /** Categoría en texto libre ("Frutos", "Aceites") → columna categoria_texto. */
  @IsOptional()
  @IsString()
  @MaxLength(120)
  tipo?: string;

  /** Nombre del producto; matchea producto real o genera categoría propuesta. */
  @IsOptional()
  @IsString()
  @MaxLength(200)
  producto?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  organizacion?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  autor?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  ubicacion?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  imagen?: string;

  /** "YYYY-MM-DD". */
  @IsOptional()
  @IsString()
  fecha?: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CicloDto)
  ciclos?: CicloDto[];
}

export class UpdatePublicacionDto extends PartialType(UpsertPublicacionDto) {}

/** PATCH de estado (moderación: aprobar/rechazar). */
export class EstadoPublicacionDto {
  @IsIn(Object.values(estado_publicacion))
  estado!: estado_publicacion;
}

export class ListPublicacionesDto extends PaginationDto {
  @IsOptional()
  @IsIn(Object.values(estado_publicacion))
  estado?: estado_publicacion;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  search?: string;
}
