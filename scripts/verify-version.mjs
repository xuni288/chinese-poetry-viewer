import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT_DIR, getCurrentRelease, readReleases } from './version.mjs';

const releases = readReleases();
const current = getCurrentRelease();
const seenVersions = new Set();
for (let i = 0; i < releases.length; i += 1) {
  const release = releases[i];
  assert.match(release.version, /^\d+\.\d+\.\d+$/, `Invalid version: ${release.version}`);
  assert.ok(Number.isInteger(release.versionCode) && release.versionCode > 0, `Invalid versionCode: ${release.versionCode}`);
  assert.ok(!seenVersions.has(release.version), `Duplicate version: ${release.version}`);
  seenVersions.add(release.version);
  if (i > 0) assert.ok(release.versionCode > releases[i - 1].versionCode, `versionCode must increase at ${release.version}`);
}

const packageJson = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'package.json'), 'utf8'));
const packageLock = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'package-lock.json'), 'utf8'));
assert.equal(packageJson.version, current.version, 'Run npm run sync-version after changing version.json');
assert.equal(packageLock.version, current.version, 'Run npm run sync-version after changing version.json');
assert.equal(packageLock.packages[''].version, current.version, 'Run npm run sync-version after changing version.json');

const gradle = fs.readFileSync(path.join(ROOT_DIR, 'android', 'app', 'build.gradle.kts'), 'utf8');
assert.ok(gradle.includes('version.json'), 'Gradle must read version.json');
const activity = fs.readFileSync(path.join(ROOT_DIR, 'android', 'app', 'src', 'main', 'java', 'io', 'github', 'tangfan852', 'poetry', 'MainActivity.kt'), 'utf8');
assert.ok(activity.includes('BuildConfig.VERSION_NAME'), 'Android runtime version must come from BuildConfig');
const app = fs.readFileSync(path.join(ROOT_DIR, 'public', 'app.js'), 'utf8');
assert.ok(!/BOOT\?\.version \|\|\s*'[\d.]+'/.test(app), 'Frontend must not hardcode a fallback version');

console.log(`Version OK: v${current.version} (${current.versionCode}), ${releases.length} monotonic releases`);
