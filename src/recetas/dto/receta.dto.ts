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
import { categoria_receta } from '@prisma/client';
import { PaginationDto } from '../../common/dto/pagination.dto';

/**
 * Los DTOs replican la forma que ya usa la UI (`RecetaRaw`): secciones de
 * ingredientes y de preparación por separado. El service las une en
 * `receta_secciones` (compartidas por nombre) al persistir.
 */

export class IngredienteSeccionDto {
  @IsOptional()
  @IsString()
  @MaxLength(200)
  seccion?: string | null;

  @IsArray()
  @IsString({ each: true })
  items!: string[];
}

export class PreparacionSeccionDto {
  @IsOptional()
  @IsString()
  @MaxLength(200)
  seccion?: string | null;

  @IsArray()
  @IsString({ each: true })
  pasos!: string[];
}

export class CreateRecetaDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(300)
  nombre!: string;

  @IsIn(Object.values(categoria_receta))
  categoria!: categoria_receta;

  @IsOptional()
  @IsString()
  contexto?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  imagen?: string;

  /** Texto completo de autores (se guarda como una sola fila, ver mapeo). */
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  autores?: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => IngredienteSeccionDto)
  ingredientes?: IngredienteSeccionDto[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PreparacionSeccionDto)
  preparacion?: PreparacionSeccionDto[];
}

export class UpdateRecetaDto extends PartialType(CreateRecetaDto) {}

export class ListRecetasDto extends PaginationDto {
  @IsOptional()
  @IsIn(Object.values(categoria_receta))
  categoria?: categoria_receta;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  search?: string;
}
