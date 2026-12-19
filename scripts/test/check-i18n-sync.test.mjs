import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { makeTempDir, writeFiles, runScript, scriptsDir } from './helpers.mjs';

const script = path.join(scriptsDir, 'check-i18n-sync.mjs');
const UK = 'i18n/uk/docusaurus-plugin-content-docs/current';

function run(cwd, args = []) {
  return runScript(script, args, { cwd });
}

test('reports in-sync trees when EN and UK have the same .md paths', (t) => {
  const root = makeTempDir(t);
  writeFiles(root, {
    'docs/intro.md': '# Intro',
    'docs/guide/a.md': '# A',
    [`${UK}/intro.md`]: '# Вступ',
    [`${UK}/guide/a.md`]: '# А',
  });
  const res = run(root);
  assert.equal(res.status, 0);
  assert.match(res.stdout, /Only in EN docs\/: 0/);
  assert.match(res.stdout, /Only in UK i18n: 0/);
});

test('lists pages that exist only in EN or only in UK, sorted', (t) => {
  const root = makeTempDir(t);
  writeFiles(root, {
    'docs/z.md': '',
    'docs/b.md': '',
    'docs/shared.md': '',
    [`${UK}/shared.md`]: '',
    [`${UK}/only-uk.md`]: '',
  });
  const res = run(root);
  assert.equal(res.status, 0, 'advisory by default');
  assert.match(res.stdout, /Only in EN docs\/: 2\n  EN b\.md\n  EN z\.md\n/);
  assert.match(res.stdout, /Only in UK i18n: 1\n  UK only-uk\.md\n/);
});

test('--strict exits 1 on drift and 0 when in sync', (t) => {
  const drift = makeTempDir(t);
  writeFiles(drift, { 'docs/a.md': '' });
  assert.equal(run(drift, ['--strict']).status, 1);

  const synced = makeTempDir(t);
  writeFiles(synced, { 'docs/a.md': '', [`${UK}/a.md`]: '' });
  assert.equal(run(synced, ['--strict']).status, 0);
});

test('ignores the generated EN-only docs/pages-index.md', (t) => {
  const root = makeTempDir(t);
  writeFiles(root, {
    'docs/pages-index.md': '# All pages index',
    'docs/a.md': '',
    [`${UK}/a.md`]: '',
  });
  const res = run(root, ['--strict']);
  assert.equal(res.status, 0);
  assert.doesNotMatch(res.stdout, /pages-index/);
});

test('only compares .md files (ignores .txt notes, images, _category_.json)', (t) => {
  const root = makeTempDir(t);
  writeFiles(root, {
    'docs/a.md': '',
    'docs/notes.txt': 'note',
    'docs/photo.jpg': 'x',
    'docs/_category_.json': '{}',
    [`${UK}/a.md`]: '',
  });
  const res = run(root, ['--strict']);
  assert.equal(res.status, 0);
  assert.match(res.stdout, /Only in EN docs\/: 0/);
});

test('a missing UK directory means every EN page is untranslated', (t) => {
  const root = makeTempDir(t);
  writeFiles(root, { 'docs/a.md': '', 'docs/b/c.md': '' });
  const res = run(root);
  assert.equal(res.status, 0);
  assert.match(res.stdout, /Only in EN docs\/: 2/);
  assert.match(res.stdout, /  EN b\/c\.md/);
  assert.match(res.stdout, /  EN a\.md/);
  assert.equal(run(root, ['--strict']).status, 1);
});

test('nested pages keep their folder prefix (same basename in different folders is drift)', (t) => {
  const root = makeTempDir(t);
  writeFiles(root, {
    'docs/guide/a.md': '',
    [`${UK}/other/a.md`]: '',
    'docs/deep/nested/page.md': '',
    [`${UK}/deep/nested/page.md`]: '',
  });
  const res = run(root, ['--strict']);
  assert.equal(res.status, 1);
  assert.match(res.stdout, /Only in EN docs\/: 1\n  EN guide\/a\.md\n/);
  assert.match(res.stdout, /Only in UK i18n: 1\n  UK other\/a\.md\n/);
  assert.doesNotMatch(res.stdout, /page\.md/);
});
