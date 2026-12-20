import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const currentApk = process.env.CURRENT_APK;
const previousApk = process.env.PREVIOUS_APK;
if (!currentApk || !previousApk) {
  throw new Error('Set CURRENT_APK and PREVIOUS_APK to the APKs being compared');
}

const androidHome = process.env.ANDROID_HOME;
if (!androidHome) throw new Error('Set ANDROID_HOME to the Android SDK directory');
const buildTools = path.join(androidHome, 'build-tools', '35.0.0');
const aapt = [path.join(buildTools, 'aapt.exe'), path.join(buildTools, 'aapt')].find((file) => fs.existsSync(file));
const apksignerJar = path.join(buildTools, 'lib', 'apksigner.jar');
const java = process.env.JAVA_HOME
  ? [path.join(process.env.JAVA_HOME, 'bin', 'java.exe'), path.join(process.env.JAVA_HOME, 'bin', 'java')].find((file) => fs.existsSync(file))
  : 'java';
if (!aapt || !fs.existsSync(apksignerJar)) throw new Error('Android build-tools 35.0.0 are required');

function packageInfo(apk) {
  const line = execFileSync(aapt, ['dump', 'badging', apk], { encoding: 'utf8' }).split(/\r?\n/).find((value) => value.startsWith('package:'));
  const name = line.match(/name='([^']+)'/)[1];
  const versionCode = Number(line.match(/versionCode='(\d+)'/)[1]);
  const versionName = line.match(/versionName='([^']+)'/)[1];
  return { name, versionCode, versionName };
}

function certificateSha256(apk) {
  const output = execFileSync(java, ['-jar', apksignerJar, 'verify', '--print-certs', apk], { encoding: 'utf8' });
  return output.match(/Signer #1 certificate SHA-256 digest: ([0-9a-f]+)/)[1];
}

const current = packageInfo(currentApk);
const previous = packageInfo(previousApk);
const currentCert = certificateSha256(currentApk);
const previousCert = certificateSha256(previousApk);

assert.equal(current.name, previous.name, 'applicationId must remain unchanged');
assert.equal(currentCert, previousCert, 'Signing certificate must remain unchanged');
assert.ok(current.versionCode > previous.versionCode, 'versionCode must increase');

console.log(`Upgrade OK: ${previous.versionName} (${previous.versionCode}) -> ${current.versionName} (${current.versionCode})`);
console.log(`applicationId: ${current.name}`);
console.log(`certificate SHA-256: ${currentCert}`);
