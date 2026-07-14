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
import { Roles } from '../common/decorators/roles.decorator';
import {
  CreateContactoDto,
  ListContactosDto,
  UpdateContactoDto,
} from './dto/contacto.dto';
import { ContactosService } from './contactos.service';

/** Gestión de contactos de la red (panel admin). */
@Controller('contactos')
export class ContactosController {
  constructor(private readonly contactosService: ContactosService) {}

  @Roles('admin')
  @Get()
  list(@Query() query: ListContactosDto) {
    return this.contactosService.list(query);
  }

  @Roles('admin')
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.contactosService.findOne(id);
  }

  @Roles('admin')
  @Post()
  create(@Body() dto: CreateContactoDto) {
    return this.contactosService.create(dto);
  }

  @Roles('admin')
  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateContactoDto) {
    return this.contactosService.update(id, dto);
  }

  @Roles('admin')
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.contactosService.remove(id);
  }
}
