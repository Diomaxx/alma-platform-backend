import { config as loadDotenv } from 'dotenv';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

/**
 * Carga `.env.test` en `process.env` de forma idempotente.
 * Lo usan tanto el globalSetup (proceso principal de jest) como cada worker
 * (via setupFiles), garantizando que la app y Prisma apunten a la DB de test.
 */
let loaded = false;

export function loadTestEnv(): void {
  if (loaded) return;
  const envPath = resolve(__dirname, '..', '..', '.env.test');
  if (!existsSync(envPath)) {
    throw new Error(
      `No se encontró ${envPath}. ¿Corriste desde la raíz del backend?`,
    );
  }
  loadDotenv({ path: envPath, override: true });
  loaded = true;
}
