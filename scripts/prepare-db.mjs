import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const cwd = process.cwd();
const shouldPush = process.argv.includes('--push');

// Load .env if present and variables aren't already set
for (const envFile of ['.env.local', '.env']) {
  const fullPath = path.join(cwd, envFile);
  if (fs.existsSync(fullPath)) {
    const content = fs.readFileSync(fullPath, 'utf8');
    for (const line of content.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eq = trimmed.indexOf('=');
      if (eq === -1) continue;
      const key = trimmed.slice(0, eq).trim();
      let val = trimmed.slice(eq + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      if (!process.env[key]) {
        process.env[key] = val;
      }
    }
  }
}

const rawDbUrl =
  process.env.DATABASE_URL ||
  process.env.DATABASE_URL_POOLED ||
  process.env.POSTGRES_PRISMA_URL ||
  '';

const isPostgres = rawDbUrl.startsWith('postgres://') || rawDbUrl.startsWith('postgresql://');
const schemaPath = isPostgres ? 'prisma/schema.postgres.prisma' : 'prisma/schema.prisma';

console.log(
  `[prepare-db] Using ${isPostgres ? 'PostgreSQL' : 'SQLite'} schema (${schemaPath})`
);

execSync(`npx prisma generate --schema=${schemaPath}`, {
  stdio: 'inherit',
  env: {
    ...process.env,
    ...(isPostgres && !process.env.DATABASE_URL ? { DATABASE_URL: rawDbUrl } : {}),
  },
});

if (shouldPush && isPostgres) {
  console.log('[prepare-db] Syncing PostgreSQL tables via prisma db push...');
  execSync(`npx prisma db push --schema=${schemaPath} --skip-generate`, {
    stdio: 'inherit',
    env: {
      ...process.env,
      ...(process.env.DATABASE_URL ? {} : { DATABASE_URL: rawDbUrl }),
    },
  });
}
