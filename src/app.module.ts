import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { AppController } from './app.controller';
import { AuthModule } from './auth/auth.module';
import { SupabaseAuthGuard } from './auth/guards/supabase-auth.guard';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { RolesGuard } from './common/guards/roles.guard';
import { SerializeInterceptor } from './common/interceptors/serialize.interceptor';
import { CatalogosModule } from './catalogos/catalogos.module';
import { ContactosModule } from './contactos/contactos.module';
import { validate } from './config/env.validation';
import { DatabaseModule } from './database/database.module';
import { HealthModule } from './health/health.module';
import { IntercambiosModule } from './intercambios/intercambios.module';
import { MenusModule } from './menus/menus.module';
import { ProductosModule } from './productos/productos.module';
import { PublicacionesModule } from './publicaciones/publicaciones.module';
import { RecetasModule } from './recetas/recetas.module';
import { UsersModule } from './users/users.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      validate,
    }),
    AuthModule,
    UsersModule,
    DatabaseModule,
    HealthModule,
    ProductosModule,
    CatalogosModule,
    RecetasModule,
    MenusModule,
    PublicacionesModule,
    IntercambiosModule,
    ContactosModule,
  ],
  controllers: [AppController],
  providers: [
    // Orden importa: primero autentica (y sincroniza user), luego autoriza.
    { provide: APP_GUARD, useClass: SupabaseAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
    { provide: APP_INTERCEPTOR, useClass: SerializeInterceptor },
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
  ],
})
export class AppModule {}
