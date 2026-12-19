import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {
  makeTempDir,
  writeFiles,
  runScript,
  scriptsDir,
  PNG,
} from './helpers.mjs';

const script = path.join(scriptsDir, 'check-missing-images.mjs');
const UK = 'i18n/uk/docusaurus-plugin-content-docs/current';

function run(cwd, args = []) {
  return runScript(script, args, { cwd });
}

test('resolves /img/... refs against static/ and reports nothing when present', (t) => {
  const root = makeTempDir(t);
  writeFiles(root, {
    'static/img/ok.png': PNG,
    'docs/a.md': '![ok](/img/ok.png)\n',
  });
  const res = run(root, ['--strict']);
  assert.equal(res.status, 0);
  assert.match(res.stdout, /Missing image refs: 0/);
});

test('reports missing /img refs with file and ref, in docs and i18n', (t) => {
  const root = makeTempDir(t);
  writeFiles(root, {
    'docs/a.md': '![x](/img/missing.png)\n',
    [`${UK}/a.md`]: '![y](/img/also-missing.png "title")\n',
  });
  const res = run(root);
  assert.equal(res.status, 0, 'advisory by default');
  assert.match(res.stdout, /docs\/a\.md -> \/img\/missing\.png/);
  assert.match(
    res.stdout,
    /i18n\/uk\/docusaurus-plugin-content-docs\/current\/a\.md -> \/img\/also-missing\.png/,
  );
  assert.match(res.stdout, /Missing image refs: 2/);
  assert.equal(run(root, ['--strict']).status, 1);
});

test('resolves relative refs against the markdown file directory', (t) => {
  const root = makeTempDir(t);
  writeFiles(root, {
    'docs/guide/images/here.png': PNG,
    'docs/guide/page.md':
      '![here](./images/here.png)\n![gone](./images/gone.png)\n![up](../shared.png)\n',
    'docs/shared.png': PNG,
  });
  const res = run(root);
  assert.match(res.stdout, /docs\/guide\/page\.md -> \.\/images\/gone\.png/);
  assert.doesNotMatch(res.stdout, /here\.png/);
  assert.doesNotMatch(res.stdout, /shared\.png/);
  assert.match(res.stdout, /Missing image refs: 1/);
});

test('skips external http(s) and pathname:// refs', (t) => {
  const root = makeTempDir(t);
  writeFiles(root, {
    'docs/a.md':
      '![a](https://example.com/a.png)\n![b](http://example.com/b.png)\n![c](pathname:///img/c.png)\n',
  });
  const res = run(root, ['--strict']);
  assert.equal(res.status, 0);
  assert.match(res.stdout, /Missing image refs: 0/);
});

test('refs inside HTML comments are listed as hidden and not counted', (t) => {
  const root = makeTempDir(t);
  writeFiles(root, {
    'docs/a.md':
      '<!-- hidden gallery\n![h](/img/hidden.png)\n-->\n\n![v](/img/visible.png)\n',
  });
  const res = run(root, ['--strict']);
  assert.equal(res.status, 1);
  assert.match(res.stdout, /Hidden \(inside HTML comments, not counted\): 1/);
  assert.match(res.stdout, /  docs\/a\.md -> \/img\/hidden\.png/);
  assert.match(res.stdout, /Missing image refs: 1/);

  const onlyHidden = makeTempDir(t);
  writeFiles(onlyHidden, { 'docs/a.md': '<!-- ![h](/img/hidden.png) -->\n' });
  assert.equal(run(onlyHidden, ['--strict']).status, 0);
});

test('scans .mdx files as well as .md files', (t) => {
  const root = makeTempDir(t);
  writeFiles(root, { 'docs/a.mdx': '![x](/img/nope.png)\n' });
  const res = run(root);
  assert.match(res.stdout, /docs\/a\.mdx -> \/img\/nope\.png/);
  assert.match(res.stdout, /Missing image refs: 1/);
});

test('handles a repo without docs/ or i18n/ directories', (t) => {
  const root = makeTempDir(t);
  const res = run(root, ['--strict']);
  assert.equal(res.status, 0);
  assert.match(res.stdout, /Missing image refs: 0/);
});
