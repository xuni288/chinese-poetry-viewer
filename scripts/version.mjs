import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export function readReleases() {
  const data = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'version.json'), 'utf8'));
  if (!Array.isArray(data.releases) || data.releases.length === 0) {
    throw new Error('version.json must contain a non-empty releases array');
  }
  return data.releases;
}

export function getCurrentRelease() {
  return readReleases().at(-1);
}
