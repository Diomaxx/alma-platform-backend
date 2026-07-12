import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';

/**
 * Flags de autorización del wizard de productores (nombres tal cual los envía
 * el front). Se persisten en `users` (acepta_*) y `producer_profiles` (*_authorized).
 */
export class AutorizacionesDto {
  @IsOptional()
  @IsBoolean()
  truth?: boolean;

  @IsOptional()
  @IsBoolean()
  contactFan?: boolean;

  @IsOptional()
  @IsBoolean()
  publicReview?: boolean;

  @IsOptional()
  @IsBoolean()
  editorial?: boolean;

  @IsOptional()
  @IsBoolean()
  shareContact?: boolean;
}

/**
 * Payload de `POST /auth/register`. Un solo endpoint para ambos wizards,
 * discriminado por `perfil`. Los campos calzan con lo que ya envían
 * ProductorWizard y GastronomicoWizard (ver DECISIONES_MAPEO.md).
 */
export class RegisterDto {
  @IsIn(['productor', 'gastronomico'])
  perfil!: 'productor' | 'gastronomico';

  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  nombre!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  actorType!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  contactName!: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  telefono?: string;

  /** Nombre del restaurante/organización (gastronómico). */
  @IsOptional()
  @IsString()
  @MaxLength(200)
  organizacion?: string;

  /** Municipio (productor) o ciudad (gastronómico). Match-or-create en `ubicaciones`. */
  @IsOptional()
  @IsString()
  @MaxLength(120)
  ubicacion?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  comunidad?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  mensaje?: string;

  /** Claves de productos seleccionados en el wizard (selected_product_keys). */
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  productos?: string[];

  /** Roles en la cadena productiva → user_usos_perfil (productor). */
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  usos?: string[];

  @IsOptional()
  @ValidateNested()
  @Type(() => AutorizacionesDto)
  autorizaciones?: AutorizacionesDto;

  /** Alias plano que también manda el wizard de productores. */
  @IsOptional()
  @IsBoolean()
  compartirContacto?: boolean;

  // --- Solo gastronómico ---

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  cocina?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  categorias?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  comunicacion?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  alertas?: string[];
}
