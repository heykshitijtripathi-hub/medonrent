import fs from 'fs';
import path from 'path';
import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function resolveDatabaseUrl(): string | undefined {
  const envUrl = process.env.DATABASE_URL;
  // On Vercel serverless, the app bundle is read-only; copy bundled SQLite DB to /tmp if no external DB URL is provided.
  if (process.env.VERCEL && (!envUrl || envUrl.startsWith('file:'))) {
    const tmpDb = '/tmp/medonrent.db';
    if (!fs.existsSync(tmpDb)) {
      const bundledDb = path.join(process.cwd(), 'prisma', 'dev.db');
      if (fs.existsSync(bundledDb)) {
        fs.copyFileSync(bundledDb, tmpDb);
      }
    }
    return `file:${tmpDb}`;
  }
  return envUrl;
}

const datasourceUrl = resolveDatabaseUrl();

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    ...(datasourceUrl ? { datasources: { db: { url: datasourceUrl } } } : {}),
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}

export default prisma;
