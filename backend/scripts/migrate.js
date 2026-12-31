import 'dotenv/config';
import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { migrationPool, closeMigrationPool } from '../src/db/migration-pool.js';
import { isMigrationCoveredByProductionHistory } from '../src/lib/migration-compatibility.js';

const migrationsDirectory = fileURLToPath(new URL('../migrations/', import.meta.url));
const lockKey = 746_821_114;
// The original 030 already produced the same normalized question bank when it succeeded.
const originalNormalizationChecksums = new Set([
  '40a1befddf3214c977dee2adb31a5bb1f9896f40f4fec89ae6b4480a3de7cff7',
  'c92d53abe90b07e802258e0ce21db4abe2ae572712ee2cbdf05d3521db79f823',
  '32cf0645b6f14a838663427897b44d2e41503ae0b3006ce66ca5c74f61b4046c'
]);
const revisedNormalizationChecksums = new Set([
  '9937a54542f7005d9a4ec2a368d0a90d85cecafaf9a5d1c11d3be1aee0005b44',
  'ac6cacd2af0e3d772de593c5a7dbd9cfd7d90316395eef0e6b24640fa461c5d0',
]);

try {
  const client = await migrationPool.connect();
  try {
    await client.query('SELECT pg_advisory_lock($1)', [lockKey]);
    await client.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
      name TEXT PRIMARY KEY,
      checksum CHAR(64) NOT NULL,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )`);

    const files = (await readdir(migrationsDirectory)).filter((file) => file.endsWith('.sql')).sort();
    const migrationHistory = await client.query('SELECT name, checksum FROM schema_migrations');
    const appliedMigrations = new Map(migrationHistory.rows.map(({ name, checksum }) => [name, checksum]));
    for (const file of files) {
      const sql = await readFile(path.join(migrationsDirectory, file), 'utf8');
      const checksum = createHash('sha256').update(sql).digest('hex');
      const existing = await client.query('SELECT checksum FROM schema_migrations WHERE name = $1', [file]);
      if (existing.rowCount) {
        const appliedChecksum = existing.rows[0].checksum;
        const isOriginalNormalization = file === '030_normalize_baseline_questions_to_three_choices.sql'
          && originalNormalizationChecksums.has(appliedChecksum)
          && revisedNormalizationChecksums.has(checksum);
        if (appliedChecksum !== checksum && !isOriginalNormalization) {
          throw new Error(`Applied migration was modified: ${file}`);
        }
        console.log(`skip ${file}`);
        continue;
      }

      if (isMigrationCoveredByProductionHistory(file, appliedMigrations)) {
        console.log(`skip ${file} (covered by recorded production migration history)`);
        continue;
      }

      await client.query('BEGIN');
      try {
        await client.query(sql);
        await client.query('INSERT INTO schema_migrations(name, checksum) VALUES ($1, $2)', [file, checksum]);
        await client.query('COMMIT');
        appliedMigrations.set(file, checksum);
        console.log(`applied ${file}`);
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      }
    }
  } finally {
    try { await client.query('SELECT pg_advisory_unlock($1)', [lockKey]); } finally { client.release(); }
  }
} catch (error) {
  console.error('Database migration failed:', error.message);
  process.exitCode = 1;
} finally {
  await closeMigrationPool();
}
