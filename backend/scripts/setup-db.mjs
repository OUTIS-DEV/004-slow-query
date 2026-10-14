import { readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import pg from 'pg';

const { Pool } = pg;
const backendRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
dotenv.config({ path: resolve(backendRoot, '../.env') });
const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error('DATABASE_URL is required. Copy .env.example to .env and configure PostgreSQL.');
}

const pool = new Pool({ connectionString: databaseUrl });

try {
  const schema = await readFile(resolve(backendRoot, 'src/database/schema.sql'), 'utf8');
  const seed = await readFile(resolve(backendRoot, 'src/database/seed.sql'), 'utf8');
  await pool.query(schema);
  await pool.query(seed);
  const result = await pool.query('SELECT COUNT(*)::int AS count FROM challenge_004.tasks');
  console.log(`Database ready with ${result.rows[0].count.toLocaleString()} tasks.`);
} finally {
  await pool.end();
}
