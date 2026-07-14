import { PartialType } from '@nestjs/swagger';
import {
  IsIn,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { PaginationDto } from '../../common/dto/pagination.dto';

/**
 * Payload con la forma del view-model `Intercambio` del front (labels legibles).
 * El service mapea labels → enums y resuelve `productor`/`categoria`/`ubicacion`
 * a FKs. El `creadoPor` del body se ignora: el autor es el usuario autenticado.
 */
export class CreateIntercambioDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(300)
  titulo!: string;

  @IsIn(['RAW_MATERIAL', 'SERVICIOS'])
  tipo!: 'RAW_MATERIAL' | 'SERVICIOS';

  /** "En Temporada" | "Disponible". */
  @IsOptional()
  @IsString()
  estado?: string;

  @IsOptional()
  @IsString()
  busca?: string;

  /** Rango/precio en texto libre ("Bs. 350 - 420 / Lote", "A convenir"). */
  @IsOptional()
  @IsString()
  @MaxLength(200)
  rango?: string;

  /** Nombre del productor/proveedor → contacto (match-or-create, obligatorio). */
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  productor!: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  rolProductor?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  ubicacion?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  categoria?: string;

  /** "Proponer Trato" | "Enviar Consulta". */
  @IsOptional()
  @IsString()
  accion?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  imagen?: string;

  /** Datos crudos del formulario original (se guardan en raw_payload). */
  @IsOptional()
  @IsObject()
  raw?: Record<string, unknown>;
}

export class UpdateIntercambioDto extends PartialType(CreateIntercambioDto) {}

export class ListIntercambiosDto extends PaginationDto {
  @IsOptional()
  @IsIn(['RAW_MATERIAL', 'SERVICIOS'])
  tipo?: 'RAW_MATERIAL' | 'SERVICIOS';

  @IsOptional()
  @IsString()
  @MaxLength(120)
  categoria?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  search?: string;
}
