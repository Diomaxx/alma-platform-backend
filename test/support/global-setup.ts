import { execSync } from 'node:child_process';
import { loadTestEnv } from './env';

/**
 * Corre UNA vez antes de toda la suite e2e (jest globalSetup).
 *
 * Prerequisito: el contenedor `alma-test-db` ya está arriba y healthy
 * (el script `test:e2e` hace `docker compose up -d --wait` antes de jest).
 *
 * Aplica las migraciones y siembra la DB de test. Ambas operaciones son
 * idempotentes, así que re-correr la suite sobre un contenedor ya migrado
 * no rompe nada.
 */
export default async function globalSetup(): Promise<void> {
  loadTestEnv();

  const env = { ...process.env };
  const run = (cmd: string) =>
    execSync(cmd, { stdio: 'inherit', env, cwd: process.cwd() });

  // Reintentos por si la DB tarda un instante en aceptar conexiones.
  let migrated = false;
  let lastErr: unknown;
  for (let attempt = 1; attempt <= 5 && !migrated; attempt++) {
    try {
      run('npx prisma migrate deploy');
      migrated = true;
    } catch (err) {
      lastErr = err;
      console.warn(`[global-setup] migrate deploy intento ${attempt} falló, reintentando…`);
      await new Promise((r) => setTimeout(r, 2000));
    }
  }
  if (!migrated) {
    throw new Error(
      `[global-setup] No se pudo migrar la DB de test. ¿Está arriba el contenedor? (docker compose -f docker-compose.test.yml up -d --wait)\n${String(lastErr)}`,
    );
  }

  run('npx prisma db seed');
}
