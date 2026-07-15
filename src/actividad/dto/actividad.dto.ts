import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import { categoria_actividad } from '@prisma/client';
import { PaginationDto } from '../../common/dto/pagination.dto';

export class ListActividadDto extends PaginationDto {
  @IsOptional()
  @IsIn(Object.values(categoria_actividad))
  categoria?: categoria_actividad;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  search?: string;
}
