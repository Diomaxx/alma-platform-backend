/**
 * Teardown global de la suite e2e.
 *
 * A propósito NO baja el contenedor: dejar la DB arriba hace que re-correr
 * la suite sea instantáneo (migrate/seed idempotentes) y permite inspeccionar
 * el estado con `prisma studio`. Para destruir todo (tmpfs → nada persiste):
 *   npm run test:e2e:down
 */
export default async function globalTeardown(): Promise<void> {
  // no-op
}
