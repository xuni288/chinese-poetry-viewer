import fs from 'node:fs';
import path from 'node:path';
import { ROOT_DIR, getCurrentRelease } from './version.mjs';

const current = getCurrentRelease();
for (const file of ['package.json', 'package-lock.json']) {
  const filePath = path.join(ROOT_DIR, file);
  const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  data.version = current.version;
  if (file === 'package-lock.json' && data.packages?.['']) data.packages[''].version = current.version;
  fs.writeFileSync(filePath, `${JSON.stringify(data, null, 2)}\n`);
}
console.log(`Synchronized npm metadata to v${current.version} (${current.versionCode})`);
