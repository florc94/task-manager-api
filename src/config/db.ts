import { PrismaClient } from '@prisma/client';

// Reuse a single PrismaClient instance across the app (recommended by Prisma
// to avoid exhausting DB connections, especially in dev with hot-reload).
declare global {
  // eslint-disable-next-line no-var
  var prismaGlobal: PrismaClient | undefined;
}

export const prisma = global.prismaGlobal ?? new PrismaClient();

if (process.env.NODE_ENV !== 'production') {
  global.prismaGlobal = prisma;
}
