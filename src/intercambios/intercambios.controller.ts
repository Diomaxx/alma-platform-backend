import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../auth/types/authenticated-request.type';
import { Public } from '../common/decorators/public.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import {
  CreateIntercambioDto,
  ListIntercambiosDto,
  UpdateIntercambioDto,
} from './dto/intercambio.dto';
import { IntercambiosService } from './intercambios.service';

@Controller('intercambios')
export class IntercambiosController {
  constructor(private readonly intercambiosService: IntercambiosService) {}

  /** Marketplace público. */
  @Public()
  @Get()
  list(@Query() query: ListIntercambiosDto) {
    return this.intercambiosService.list(query);
  }

  @Public()
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.intercambiosService.findOne(id);
  }

  /** Publicar una oferta: requiere sesión (cualquier usuario autenticado). */
  @Post()
  create(
    @Body() dto: CreateIntercambioDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.intercambiosService.create(dto, user.id);
  }

  @Roles('admin')
  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateIntercambioDto) {
    return this.intercambiosService.update(id, dto);
  }

  @Roles('admin')
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.intercambiosService.remove(id);
  }
}
