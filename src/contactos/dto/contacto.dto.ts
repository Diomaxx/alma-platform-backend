import { PartialType } from '@nestjs/swagger';
import {
  IsArray,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { tipo_contacto } from '@prisma/client';
import { PaginationDto } from '../../common/dto/pagination.dto';

export class CreateContactoDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  nombre!: string;

  @IsIn(Object.values(tipo_contacto))
  tipo!: tipo_contacto;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  organizacion?: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  telefono?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  email?: string;

  /** Nombre de la ubicación (match-or-create). */
  @IsOptional()
  @IsString()
  @MaxLength(120)
  ubicacion?: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  direccion?: string;

  @IsOptional()
  @IsString()
  descripcion?: string;

  /** Nombres de productos que ofrece → contacto_productos (match por nombre). */
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  productos?: string[];
}

export class UpdateContactoDto extends PartialType(CreateContactoDto) {}

export class ListContactosDto extends PaginationDto {
  @IsOptional()
  @IsIn(Object.values(tipo_contacto))
  tipo?: tipo_contacto;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  search?: string;
}
