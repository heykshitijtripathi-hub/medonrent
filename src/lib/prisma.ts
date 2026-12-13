import fs from 'fs';
import path from 'path';
import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function resolveDatabaseUrl(): string | undefined {
  const pooledPostgresUrl =
    process.env.DATABASE_URL_POOLED ||
    process.env.POSTGRES_PRISMA_URL ||
    (process.env.DATABASE_URL &&
    (process.env.DATABASE_URL.startsWith('postgres://') ||
      process.env.DATABASE_URL.startsWith('postgresql://'))
      ? process.env.DATABASE_URL
      : undefined);

  if (pooledPostgresUrl) {
    return pooledPostgresUrl;
  }

  const envUrl = process.env.DATABASE_URL;
  // Serverless fallback only when running without an external PostgreSQL database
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
