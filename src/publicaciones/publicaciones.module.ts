import { Module } from '@nestjs/common';
import { ActividadModule } from '../actividad/actividad.module';
import { NotificacionesModule } from '../notificaciones/notificaciones.module';
import { PublicacionesController } from './publicaciones.controller';
import { PublicacionesService } from './publicaciones.service';

@Module({
  imports: [ActividadModule, NotificacionesModule],
  controllers: [PublicacionesController],
  providers: [PublicacionesService],
  exports: [PublicacionesService],
})
export class PublicacionesModule {}
