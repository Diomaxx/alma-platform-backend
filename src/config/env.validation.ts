import { plainToInstance } from 'class-transformer';
import {
  IsNumber,
  IsOptional,
  IsString,
  IsUrl,
  validateSync,
} from 'class-validator';

class EnvironmentVariables {
  @IsString()
  DATABASE_URL!: string;

  @IsOptional()
  @IsString()
  DIRECT_URL?: string;

  @IsUrl({
    require_tld: false,
    require_protocol: true,
  })
  SUPABASE_URL!: string;

  @IsOptional()
  @IsString()
  SUPABASE_PROJECT_REF?: string;

  @IsString()
  SUPABASE_ANON_KEY!: string;

  @IsString()
  SUPABASE_SERVICE_ROLE_KEY!: string;

  @IsOptional()
  @IsString()
  SUPABASE_JWT_SECRET?: string;

  @IsOptional()
  @IsString()
  SUPABASE_JWT_AUDIENCE?: string;

  @IsOptional()
  @IsUrl({
    require_tld: false,
    require_protocol: true,
  })
  FRONTEND_URL?: string;

  @IsOptional()
  @IsNumber()
  PORT?: number;

  /** Emails (CSV) que se promueven a admin al autenticarse por primera vez. */
  @IsOptional()
  @IsString()
  ADMIN_EMAILS?: string;

  @IsOptional()
  @IsString()
  NODE_ENV?: string;

  /** "true" habilita el bypass de auth para E2E (jamás en producción). */
  @IsOptional()
  @IsString()
  E2E_TEST_AUTH?: string;
}

export function validate(config: Record<string, unknown>) {
  const validatedConfig = plainToInstance(EnvironmentVariables, config, {
    enableImplicitConversion: true,
  });

  const errors = validateSync(validatedConfig, {
    skipMissingProperties: false,
  });

  if (errors.length > 0) {
    throw new Error(errors.toString());
  }

  return validatedConfig;
}
