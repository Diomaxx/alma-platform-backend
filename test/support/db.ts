import { PrismaClient } from '@prisma/client';

/**
 * Cliente Prisma independiente para las aserciones y limpieza en los tests
 * (leer/borrar filas directamente, sin pasar por la API). Apunta a la misma
 * DB de test vía `DATABASE_URL` de `.env.test`.
 */
let client: PrismaClient | undefined;

export function testDb(): PrismaClient {
  client ??= new PrismaClient();
  return client;
}

export async function disconnectTestDb(): Promise<void> {
  await client?.$disconnect();
  client = undefined;
}
