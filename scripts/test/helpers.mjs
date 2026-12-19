/**
 * Shared helpers for the zero-dependency script tests (`node --test`).
 *
 * Each test runs a repo script as a child process inside a throw-away fixture
 * directory, so the real docs/, i18n/ and build/ trees are never touched.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const scriptsDir = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);

/** Create an empty temp dir that is removed after the test. */
export function makeTempDir(t, prefix = 'assemblya-scripts-') {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}

/** Write `files` ({ relativePath: contents }) under `root`, creating dirs. */
export function writeFiles(root, files) {
  for (const [rel, contents] of Object.entries(files)) {
    const full = path.join(root, rel);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, contents);
  }
}

/**
 * Copy the given scripts into `<root>/scripts/` so scripts that resolve the
 * repo root from their own location (generate-docs-index, check-build-images)
 * operate on the fixture instead of the real repository.
 */
export function copyScripts(root, names) {
  fs.mkdirSync(path.join(root, 'scripts'), { recursive: true });
  for (const name of names) {
    fs.copyFileSync(
      path.join(scriptsDir, name),
      path.join(root, 'scripts', name),
    );
  }
}

/** Run `node <script> ...args` with cwd `cwd`; returns { status, stdout, stderr }. */
export function runScript(script, args = [], { cwd, env = {} } = {}) {
  const res = spawnSync(process.execPath, [script, ...args], {
    cwd,
    encoding: 'utf8',
    env: { ...process.env, GITHUB_STEP_SUMMARY: '', ...env },
  });
  return { status: res.status, stdout: res.stdout, stderr: res.stderr };
}

// Tiny valid-looking image byte sequences (only the magic bytes matter).
export const JPEG = Buffer.from([
  0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46,
]);
export const PNG = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);
export const GIF = Buffer.from('GIF89a\x01\x00', 'latin1');
export const WEBP = Buffer.from('RIFF\x00\x00\x00\x00WEBPVP8 ', 'latin1');
export const ICO = Buffer.from([0x00, 0x00, 0x01, 0x00, 0x01, 0x00]);
export const BMP = Buffer.from('BM\x00\x00\x00\x00', 'latin1');
export const SVG = '<svg xmlns="http://www.w3.org/2000/svg"></svg>\n';
export const LFS_POINTER =
  'version https://git-lfs.github.com/spec/v1\noid sha256:abc\nsize 123\n';
