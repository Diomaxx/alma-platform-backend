import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';

/**
 * Marca una ruta (o controller entero) como pública: el guard global de auth
 * la deja pasar sin token. Todo lo no marcado exige Bearer de Supabase.
 */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
