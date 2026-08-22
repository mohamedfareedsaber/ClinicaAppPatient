#!/usr/bin/env node
/**
 * Low-memory Android run helper for 16GB Windows machines.
 * Builds with Gradle directly (more reliable than Expo device name matching),
 * installs to the first authorized device, then starts Metro.
 */
import { spawn, spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const androidDir = path.join(root, 'android');
const isWin = process.platform === 'win32';
const gradlew = path.join(androidDir, isWin ? 'gradlew.bat' : 'gradlew');

function run(command, args, opts = {}) {
  const result = spawnSync(command, args, {
    encoding: 'utf8',
    shell: isWin,
    ...opts
  });
  if (result.status && result.status !== 0 && opts.throwOnError !== false) {
    if (result.stdout) process.stdout.write(result.stdout);
    if (result.stderr) process.stderr.write(result.stderr);
    process.exit(result.status);
  }
  return result;
}

function adbDevices() {
  const result = run('adb', ['devices', '-l'], { throwOnError: false });
  return (result.stdout || '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('List of devices'))
    .map((line) => {
      const parts = line.split(/\s+/);
      return { id: parts[0], state: parts[1], raw: line };
    })
    .filter((device) => device.state === 'device');
}

const devices = adbDevices();
const physical = devices.find((device) => !device.id.startsWith('emulator-'));
const emulator = devices.find((device) => device.id.startsWith('emulator-'));
const target = physical ?? emulator;

if (!target) {
  console.error('No Android device/emulator connected (authorized).');
  console.error('Check: adb devices');
  process.exit(1);
}

const abi = physical ? 'arm64-v8a' : 'x86_64';
console.log(`Using ${physical ? 'physical device' : 'emulator'}: ${target.id}`);
console.log(`ABI: ${abi}`);
console.log('CMAKE_BUILD_PARALLEL_LEVEL=1');

const env = {
  ...process.env,
  ANDROID_SERIAL: target.id,
  CMAKE_BUILD_PARALLEL_LEVEL: '1',
  ORG_GRADLE_PROJECT_reactNativeArchitectures: abi,
  reactNativeArchitectures: abi
};

console.log('\n[1/3] Building debug APK with Gradle...');
run(
  gradlew,
  [
    'app:assembleDebug',
    '-x',
    'lint',
    '-x',
    'test',
    `--project-prop`,
    `reactNativeArchitectures=${abi}`,
    '-PreactNativeArchitectures=' + abi
  ],
  { cwd: androidDir, env, stdio: 'inherit', throwOnError: true }
);

console.log('\n[2/3] Installing APK...');
run(
  gradlew,
  [
    'app:installDebug',
    `-PreactNativeArchitectures=${abi}`,
    `-PdeviceSerial=${target.id}`
  ],
  { cwd: androidDir, env, stdio: 'inherit', throwOnError: true }
);

console.log('\n[3/3] Launching app + Metro...');
run(
  'adb',
  [
    '-s',
    target.id,
    'shell',
    'am',
    'start',
    '-n',
    'com.ma3n.clinic/.MainActivity'
  ],
  { env, stdio: 'inherit', throwOnError: false }
);

const metro = spawn('npx', ['expo', 'start', '--dev-client'], {
  cwd: root,
  env,
  stdio: 'inherit',
  shell: isWin
});

metro.on('exit', (code) => process.exit(code ?? 0));
