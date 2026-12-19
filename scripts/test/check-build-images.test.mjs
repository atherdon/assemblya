import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  makeTempDir,
  writeFiles,
  copyScripts,
  runScript,
  JPEG,
  PNG,
  GIF,
  WEBP,
  ICO,
  BMP,
  SVG,
  LFS_POINTER,
} from './helpers.mjs';

function fixture(t, files) {
  const root = makeTempDir(t);
  copyScripts(root, ['check-build-images.mjs']);
  writeFiles(root, { 'build/.keep': '', ...files });
  return root;
}

function run(root, args = [], env = {}) {
  return runScript(
    path.join(root, 'scripts', 'check-build-images.mjs'),
    [
      ...(args.includes('--build-dir') ? [] : ['--build-dir', 'build']),
      ...(args.includes('--base-url') ? [] : ['--base-url', '/assemblya/']),
      ...args,
    ],
    { cwd: root, env },
  );
}

test('passes when every referenced local image exists and has image bytes', (t) => {
  const root = fixture(t, {
    'build/img/a.jpg': JPEG,
    'build/img/b.png': PNG,
    'build/index.html':
      '<img src="/assemblya/img/a.jpg"><img src="/assemblya/img/b.png">',
  });
  const res = run(root);
  assert.equal(res.status, 0);
  assert.match(res.stdout, /image refs checked: 2/);
  assert.match(res.stdout, /\*\*failures: 0\*\*/);
  assert.match(res.stdout, /All referenced local images exist/);
});

test('accepts gif, webp, ico, bmp, svg and xml-declared svg files', (t) => {
  const root = fixture(t, {
    'build/img/a.gif': GIF,
    'build/img/b.webp': WEBP,
    'build/img/c.ico': ICO,
    'build/img/d.bmp': BMP,
    'build/img/e.svg': SVG,
    'build/img/f.svg': '<?xml version="1.0"?>\n' + SVG,
    'build/index.html': ['a.gif', 'b.webp', 'c.ico', 'd.bmp', 'e.svg', 'f.svg']
      .map((f) => `<img src="/assemblya/img/${f}">`)
      .join(''),
  });
  const res = run(root);
  assert.equal(res.status, 0, res.stdout);
  assert.match(res.stdout, /image refs checked: 6/);
});

test('fails with exit 1 and a table row for a missing image', (t) => {
  const root = fixture(t, {
    'build/docs/page.html': '<img src="/assemblya/img/missing.png">',
  });
  const res = run(root);
  assert.equal(res.status, 1);
  assert.match(res.stdout, /\*\*failures: 1\*\*/);
  assert.match(
    res.stdout,
    /\| `docs\/page\.html` \| img-src \| `\/assemblya\/img\/missing\.png` \| missing \|/,
  );
  assert.match(res.stdout, /### `docs\/page\.html` \(1\)/);
});

test('flags empty files, Git LFS pointers and non-image content', (t) => {
  const root = fixture(t, {
    'build/img/empty.png': '',
    'build/img/lfs.jpg': LFS_POINTER,
    'build/img/stub.png': '\r\n',
    'build/index.html':
      '<img src="/assemblya/img/empty.png"><img src="/assemblya/img/lfs.jpg"><img src="/assemblya/img/stub.png">',
  });
  const res = run(root);
  assert.equal(res.status, 1);
  assert.match(res.stdout, /`\/assemblya\/img\/empty\.png` \| empty-file/);
  assert.match(res.stdout, /`\/assemblya\/img\/lfs\.jpg` \| git-lfs-pointer/);
  assert.match(res.stdout, /`\/assemblya\/img\/stub\.png` \| not-an-image/);
  assert.match(res.stdout, /\*\*failures: 3\*\*/);
});

test('allowlist matches raw ref, site path or basename, and ignores # comments', (t) => {
  const root = fixture(t, {
    'build/img/lfs.jpg': LFS_POINTER,
    'build/index.html':
      '<img src="/assemblya/img/raw.png"><img src="/assemblya/img/site.png"><img src="/assemblya/img/lfs.jpg">',
    'scripts/allow.txt':
      '# comment only\n/assemblya/img/raw.png # inline comment\n\n/img/site.png\nlfs.jpg\n',
  });
  const res = run(root, ['--allowlist', 'scripts/allow.txt']);
  assert.equal(res.status, 0, res.stdout);
  assert.match(res.stdout, /allowlist entries: 3, allowlisted hits: 3/);
  assert.match(res.stdout, /\*\*failures: 0\*\*/);
});

test('checks srcset candidates on <img> and <source>, and <source src>', (t) => {
  const root = fixture(t, {
    'build/img/ok.png': PNG,
    'build/index.html':
      '<img src="/assemblya/img/ok.png" srcset="/assemblya/img/ok.png 1x, /assemblya/img/missing-2x.png 2x">' +
      '<picture><source srcset="/assemblya/img/missing-source.webp"><source src="/assemblya/img/missing-source2.png"></picture>',
  });
  const res = run(root);
  assert.equal(res.status, 1);
  assert.match(
    res.stdout,
    /img-srcset \| `\/assemblya\/img\/missing-2x\.png` \| missing/,
  );
  assert.match(
    res.stdout,
    /source-srcset \| `\/assemblya\/img\/missing-source\.webp` \| missing/,
  );
  assert.match(
    res.stdout,
    /source-src \| `\/assemblya\/img\/missing-source2\.png` \| missing/,
  );
  assert.match(res.stdout, /\*\*failures: 3\*\*/);
});

test('checks inline style url(...) and CSS url(...) image refs', (t) => {
  const root = fixture(t, {
    'build/img/ok.png': PNG,
    'build/index.html': `<div style="background: url('/assemblya/img/inline-missing.png')"></div>`,
    'build/assets/site.css':
      '.a{background:url(/assemblya/img/ok.png)}.b{background:url("/assemblya/img/css-missing.jpg")}.c{background:url(/assemblya/fonts/x.woff2)}',
  });
  const res = run(root);
  assert.equal(res.status, 1);
  assert.match(
    res.stdout,
    /css-url-inline \| `\/assemblya\/img\/inline-missing\.png`/,
  );
  assert.match(
    res.stdout,
    /\| `assets\/site\.css` \| css-url \| `\/assemblya\/img\/css-missing\.jpg`/,
  );
  assert.doesNotMatch(res.stdout, /woff2/, 'non-image CSS urls are ignored');
  assert.match(res.stdout, /\*\*failures: 2\*\*/);
});

test('resolves relative refs against the page URL, including index.html dirs', (t) => {
  const root = fixture(t, {
    'build/docs/a/photo.jpg': JPEG,
    'build/docs/a/page.html': '<img src="photo.jpg"><img src="./nope.jpg">',
    'build/docs/b/index.html': '<img src="../a/photo.jpg">',
  });
  const res = run(root);
  assert.equal(res.status, 1);
  assert.match(
    res.stdout,
    /\| `docs\/a\/page\.html` \| img-src \| `\.\/nope\.jpg` \| missing/,
  );
  assert.match(res.stdout, /\*\*failures: 1\*\*/);
});

test('strips query strings and hash fragments before looking up the file', (t) => {
  const root = fixture(t, {
    'build/img/a.png': PNG,
    'build/index.html':
      '<img src="/assemblya/img/a.png?v=2"><img src="/assemblya/img/a.png#frag">',
  });
  const res = run(root);
  assert.equal(res.status, 0, res.stdout);
});

test('skips external, data: and blob: sources', (t) => {
  const root = fixture(t, {
    'build/index.html':
      '<img src="https://example.com/a.png"><img src="http://example.com/b.png"><img src="data:image/png;base64,AAAA"><img src="blob:xyz.png">',
  });
  const res = run(root);
  assert.equal(res.status, 0);
  assert.match(
    res.stdout,
    /image refs checked: 0 \(skipped external\/data: 4\)/,
  );
});

test('respects a custom --base-url (without trailing slash) and a root base url', (t) => {
  const root = fixture(t, {
    'build/img/a.png': PNG,
    'build/index.html': '<img src="/site/img/a.png"><img src="/img/a.png">',
  });
  const custom = run(root, ['--base-url', '/site']);
  // `/site/img/a.png` has its base stripped; the bare `/img/a.png` is looked up as-is.
  assert.equal(custom.status, 0, custom.stdout);

  const wrongBase = run(root);
  assert.equal(
    wrongBase.status,
    1,
    'default /assemblya/ base does not match /site/',
  );
  assert.match(wrongBase.stdout, /`\/site\/img\/a\.png` \| missing/);

  const root2 = fixture(t, {
    'build/img/a.png': PNG,
    'build/index.html': '<img src="/img/a.png">',
  });
  assert.equal(run(root2, ['--base-url', '/']).status, 0);
});

test('exits 2 when the build directory does not exist', (t) => {
  const root = fixture(t, {});
  const res = run(root, ['--build-dir', 'does-not-exist']);
  assert.equal(res.status, 2);
  assert.match(res.stderr, /Build directory not found/);
});

test('appends the markdown report to GITHUB_STEP_SUMMARY when set', (t) => {
  const root = fixture(t, {
    'build/img/a.png': PNG,
    'build/index.html': '<img src="/assemblya/img/a.png">',
  });
  const summary = path.join(root, 'summary.md');
  const res = run(root, [], { GITHUB_STEP_SUMMARY: summary });
  assert.equal(res.status, 0);
  assert.equal(fs.readFileSync(summary, 'utf8'), res.stdout);
});

test('escapes pipes in refs so the report table is not broken', (t) => {
  const root = fixture(t, {
    'build/index.html': '<img src="/assemblya/img/a|b.png">',
  });
  const res = run(root);
  assert.equal(res.status, 1);
  assert.match(res.stdout, /`\/assemblya\/img\/a\\\|b\.png`/);
});
