import { PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { PaginationDto } from '../../common/dto/pagination.dto';

export class MenuPlatoDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(300)
  name!: string;

  @IsOptional()
  @IsString()
  description?: string;
}

export class MenuCourseDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  title!: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => MenuPlatoDto)
  dishes!: MenuPlatoDto[];
}

export class MenuCreationDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(300)
  name!: string;

  /** Acepta "Bs. 165" o 165; se persiste como Decimal (número). */
  @IsOptional()
  price?: string | number;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  origin?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  image?: string;
}

/** Payload con la forma del view-model `Menu` del front. */
export class CreateMenuDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(300)
  title!: string;

  /** Nombre del restaurante (match-or-create en `contactos`, tipo restaurante). */
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  restaurant!: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  chef?: string;

  @IsOptional()
  @IsString()
  summary?: string;

  /** Nombre de la categoría (match-or-create en `categorias_menu`). */
  @IsOptional()
  @IsString()
  @MaxLength(120)
  category?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  coverImage?: string;

  @IsOptional()
  @IsBoolean()
  featured?: boolean;

  /** Nombres de tags (match-or-create en `tags`). */
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];

  @IsOptional()
  @IsString()
  tagline?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  concepts?: string[];

  @IsOptional()
  @IsString()
  narrative?: string;

  // Trazabilidad
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100)
  farmToTablePct?: number;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  cycle?: string;

  @IsOptional()
  @IsString()
  note?: string;

  // Menú de temporada
  @IsOptional()
  @IsString()
  @MaxLength(200)
  eyebrow?: string;

  /** Nombre del ingrediente estrella (FK a producto si matchea; texto siempre). */
  @IsOptional()
  @IsString()
  @MaxLength(200)
  starIngredient?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  starImage?: string;

  @IsOptional()
  @IsString()
  quote?: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => MenuCourseDto)
  courses?: MenuCourseDto[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => MenuCreationDto)
  signatureCreations?: MenuCreationDto[];
}

export class UpdateMenuDto extends PartialType(CreateMenuDto) {}

export class ListMenusDto extends PaginationDto {
  @IsOptional()
  @IsString()
  @MaxLength(200)
  search?: string;
}
