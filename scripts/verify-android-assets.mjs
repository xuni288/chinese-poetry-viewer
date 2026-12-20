import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { Writable } from 'node:stream';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ASSETS_DIR = path.join(ROOT_DIR, 'android', 'app', 'src', 'main', 'assets');
const DB_DIR = path.join(ASSETS_DIR, 'db');
const manifest = JSON.parse(fs.readFileSync(path.join(DB_DIR, 'manifest.json'), 'utf8'));

assert.equal(manifest.version, 2, 'Database manifest schema must be version 2');
assert.match(manifest.dataVersion, /^[0-9a-f]{64}$/, 'dataVersion must be a SHA-256 digest');
assert.equal(manifest.dataVersion, manifest.sha256, 'dataVersion must bind to database content');
assert.match(manifest.upstreamCommit, /^[0-9a-f]{40}$/, 'A full upstream commit SHA is required');
assert.ok(Number.isSafeInteger(manifest.totalBytes) && manifest.totalBytes > 0);
assert.ok(Array.isArray(manifest.parts) && manifest.parts.length > 0);

async function* readParts() {
  for (const name of manifest.parts) {
    assert.match(name, /^part_[0-9]{2}\.gzpart$/, `Invalid part name: ${name}`);
    yield* fs.createReadStream(path.join(DB_DIR, name));
  }
}

const hash = crypto.createHash('sha256');
let totalBytes = 0;
await pipeline(
  Readable.from(readParts()),
  zlib.createGunzip(),
  new Writable({
    write(chunk, _encoding, callback) {
      hash.update(chunk);
      totalBytes += chunk.length;
      callback();
    },
  })
);
assert.equal(totalBytes, manifest.totalBytes, 'Extracted database size must match manifest');
assert.equal(hash.digest('hex'), manifest.sha256, 'Extracted database SHA-256 must match manifest');

const compressedBytes = manifest.parts.reduce(
  (sum, name) => sum + fs.statSync(path.join(DB_DIR, name)).size,
  0
);
assert.equal(compressedBytes, manifest.compressedBytes, 'Compressed part sizes must match manifest');

const licenseFiles = [
  'index.html',
  'app-license.txt',
  'chinese-poetry-license.txt',
  'opencc-js-license.txt',
  'opencc-js-third-party-licenses.txt',
  'apache-2.0.txt',
];
for (const name of licenseFiles) {
  const source = fs.readFileSync(path.join(ROOT_DIR, 'public', 'licenses', name));
  const packed = fs.readFileSync(path.join(ASSETS_DIR, 'www', 'licenses', name));
  assert.ok(source.equals(packed), `Packed license differs from source: ${name}`);
}
assert.match(
  fs.readFileSync(path.join(ASSETS_DIR, 'www', 'index.html'), 'utf8'),
  /href="\/licenses\/index\.html"/,
  'The Android UI must link to bundled licenses'
);

console.log(`Android assets OK: ${manifest.parts.length} parts, ${totalBytes} bytes`);
console.log(`Database SHA-256: ${manifest.sha256}`);
console.log(`Upstream commit: ${manifest.upstreamCommit}`);
console.log(`Bundled license files: ${licenseFiles.length}`);
