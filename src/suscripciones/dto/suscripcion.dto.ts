import { Type } from 'class-transformer';
import { IsInt, IsOptional } from 'class-validator';

/**
 * Suscripción a un producto XOR una categoría (nunca ambos ni ninguno; el
 * CHECK `chk_suscripciones_producto_xor_categoria` lo garantiza en DB y el
 * service lo valida antes para dar un 400 claro).
 */
export class CreateSuscripcionDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  productoId?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  categoriaId?: number;
}
