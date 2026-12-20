import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

export const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const RAW_DIR = path.join(ROOT_DIR, 'raw', 'chinese-poetry');
const DB_PATH = path.join(ROOT_DIR, 'data', 'poetry.db');

export function readDataLock() {
  return JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'data-lock.json'), 'utf8'));
}

export function verifyUpstream() {
  const lock = readDataLock();
  const commit = execFileSync('git', ['-C', RAW_DIR, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
  assert.equal(commit, lock.upstream.commit, `Upstream dataset must stay at ${lock.upstream.commit}`);
  return commit;
}

export function verifyDatabase() {
  const lock = readDataLock();
  const db = new DatabaseSync(DB_PATH, { readOnly: true });
  try {
    const meta = Object.fromEntries(db.prepare('SELECT key, value FROM meta_stats').all().map((row) => [row.key, row.value]));
    const overview = JSON.parse(meta.overview);
    const sourceScript = Object.fromEntries(
      db.prepare('SELECT source_script AS script, COUNT(*) AS count FROM poems GROUP BY source_script').all().map((row) => [row.script, row.count])
    );
    assert.equal(Number(meta.database_schema), lock.database.schema, 'Database schema mismatch');
    assert.equal(meta.content_sha256, lock.database.contentSha256, 'Database content hash mismatch');
    assert.equal(overview.totalPrimary, lock.database.totalPrimary, 'Primary poem count mismatch');
    assert.equal(overview.totalAll, lock.database.totalAll, 'Total poem count mismatch');
    assert.equal(overview.totalAuthors, lock.database.totalAuthors, 'Author count mismatch');
    assert.equal(overview.collections.length, lock.database.collections, 'Collection count mismatch');
    assert.deepEqual(sourceScript, lock.database.sourceScript, 'Source-script distribution mismatch');
    return { contentSha256: meta.content_sha256, overview, sourceScript };
  } finally {
    db.close();
  }
}
