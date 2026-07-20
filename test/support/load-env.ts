import { loadTestEnv } from './env';

// Corre en cada worker de jest antes de instanciar la app,
// para que ConfigModule/Prisma tomen la DB de test.
loadTestEnv();
