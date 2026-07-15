import { Module } from '@nestjs/common';
import { ActividadModule } from '../actividad/actividad.module';
import { RecetasController } from './recetas.controller';
import { RecetasService } from './recetas.service';

@Module({
  imports: [ActividadModule],
  controllers: [RecetasController],
  providers: [RecetasService],
  exports: [RecetasService],
})
export class RecetasModule {}
