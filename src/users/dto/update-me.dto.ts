import { IsBoolean, IsOptional, IsString, MaxLength } from 'class-validator';

/** Edición del perfil propio (`PATCH /users/me`). Todos los campos opcionales. */
export class UpdateMeDto {
  @IsOptional()
  @IsString()
  @MaxLength(200)
  nombre?: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  telefono?: string;

  @IsOptional()
  @IsBoolean()
  aceptaEditorial?: boolean;

  @IsOptional()
  @IsBoolean()
  aceptaRevisionPublica?: boolean;

  @IsOptional()
  @IsBoolean()
  aceptaVeracidad?: boolean;

  @IsOptional()
  @IsBoolean()
  compartirContacto?: boolean;

  @IsOptional()
  @IsBoolean()
  contactarFan?: boolean;
}
