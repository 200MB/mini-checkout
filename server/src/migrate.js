import { readdir, readFile } from 'node:fs/promises';
import { pool, transaction } from './db.js';

const dir = new URL('../migrations/', import.meta.url);

export async function migrate() {
  const files = (await readdir(dir)).sort();
  await transaction(async (db) => {
    // Serialises instances that boot at the same time.
    await db.query('SELECT pg_advisory_xact_lock(1)');
    await db.query('CREATE TABLE IF NOT EXISTS migrations (name TEXT PRIMARY KEY)');
    for (const name of files) {
      const { rowCount } = await db.query('SELECT 1 FROM migrations WHERE name = $1', [name]);
      if (rowCount) continue;
      await db.query(await readFile(new URL(name, dir), 'utf8'));
      await db.query('INSERT INTO migrations VALUES ($1)', [name]);
    }
  });
}

if (process.argv[1]?.endsWith('migrate.js')) {
  await migrate();
  await pool.end();
}
