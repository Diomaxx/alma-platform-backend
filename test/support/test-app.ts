import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { AppModule } from '../../src/app.module';
import { AuthService } from '../../src/auth/auth.service';
import { FakeAuthService } from './fake-auth.service';

/**
 * Levanta la app Nest para tests e2e con la MISMA config global que `main.ts`
 * (prefijo `/api`, ValidationPipe estricto). Los guards, interceptor de
 * serialización y filtro de excepciones ya vienen como APP_* desde AppModule.
 *
 * Único override: `AuthService` → `FakeAuthService` (ver fake-auth.service.ts).
 */
export async function createTestApp(): Promise<INestApplication> {
  const moduleRef: TestingModule = await Test.createTestingModule({
    imports: [AppModule],
  })
    .overrideProvider(AuthService)
    .useClass(FakeAuthService)
    .compile();

  const app = moduleRef.createNestApplication();
  app.setGlobalPrefix('api');
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );
  await app.init();
  return app;
}
