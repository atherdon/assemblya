/**
 * Zero-dependency integrity tests (node:test) for the locale JSON data in
 * src/data/ that powers the /faq, /about and /timeline pages.
 *
 * Run: node --test 'tests/*.test.mjs'
 * See docs/maintainers/site-data.md for the data model these tests guard.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dataDir = path.join(root, 'src', 'data');
const staticDir = path.join(root, 'static');
const LOCALES = ['en', 'uk', 'fr'];

function load(name, locale) {
  const file = path.join(dataDir, `${name}.${locale}.json`);
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function duplicates(values) {
  const seen = new Set();
  const dupes = new Set();
  for (const v of values) {
    if (seen.has(v)) dupes.add(v);
    seen.add(v);
  }
  return [...dupes];
}

describe('src/data files', () => {
  it('ships faq, team and timeline data for every configured locale', () => {
    for (const name of ['faq', 'team', 'timeline']) {
      for (const locale of LOCALES) {
        const file = path.join(dataDir, `${name}.${locale}.json`);
        assert.ok(fs.existsSync(file), `missing ${path.relative(root, file)}`);
      }
    }
  });

  it('has no unexpected data files', () => {
    const expected = new Set(
      ['faq', 'team', 'timeline'].flatMap((n) =>
        LOCALES.map((l) => `${n}.${l}.json`),
      ),
    );
    const extra = fs
      .readdirSync(dataDir)
      .filter((f) => f.endsWith('.json') && !expected.has(f));
    assert.deepEqual(extra, [], 'unexpected files in src/data');
  });
});

describe('FAQ data', () => {
  for (const locale of LOCALES) {
    describe(`faq.${locale}.json`, () => {
      const items = load('faq', locale);

      it('is a non-empty array of {id, question, answer}', () => {
        assert.ok(Array.isArray(items) && items.length > 0);
        for (const item of items) {
          for (const key of ['id', 'question', 'answer']) {
            assert.ok(
              isNonEmptyString(item[key]),
              `${item.id ?? '?'}: ${key} must be a non-empty string`,
            );
          }
        }
      });

      it('has unique ids (used as React keys)', () => {
        assert.deepEqual(duplicates(items.map((i) => i.id)), []);
      });
    });
  }

  it('lists the same FAQ ids, in the same order, in every locale', () => {
    const en = load('faq', 'en').map((i) => i.id);
    for (const locale of LOCALES.filter((l) => l !== 'en')) {
      assert.deepEqual(
        load('faq', locale).map((i) => i.id),
        en,
        `faq.${locale}.json ids differ from faq.en.json`,
      );
    }
  });
});

describe('Team data', () => {
  for (const locale of LOCALES) {
    describe(`team.${locale}.json`, () => {
      const members = load('team', locale);

      it('is a non-empty array of {id, name, role, initials, image?}', () => {
        assert.ok(Array.isArray(members) && members.length > 0);
        for (const m of members) {
          for (const key of ['id', 'name', 'role', 'initials']) {
            assert.ok(
              isNonEmptyString(m[key]),
              `${m.id ?? '?'}: ${key} must be a non-empty string`,
            );
          }
          if ('image' in m) {
            assert.ok(isNonEmptyString(m.image), `${m.id}: image is empty`);
          }
        }
      });

      it('has unique member ids (used as React keys)', () => {
        assert.deepEqual(duplicates(members.map((m) => m.id)), []);
      });

      it('points every image at an existing file under static/', () => {
        for (const m of members) {
          if (!m.image) continue;
          const rel = m.image.replace(/^\//, '');
          assert.ok(
            fs.existsSync(path.join(staticDir, rel)),
            `${m.id}: image ${m.image} not found in static/`,
          );
        }
      });
    });
  }
});

describe('Timeline data', () => {
  for (const locale of LOCALES) {
    describe(`timeline.${locale}.json`, () => {
      const sections = load('timeline', locale);

      it('is a non-empty array of {year, items[]}', () => {
        assert.ok(Array.isArray(sections) && sections.length > 0);
        for (const s of sections) {
          assert.ok(
            isNonEmptyString(s.year),
            'year must be a non-empty string',
          );
          assert.ok(
            Array.isArray(s.items) && s.items.length > 0,
            `${s.year}: items must be a non-empty array`,
          );
          for (const item of s.items) {
            for (const key of ['id', 'title', 'body']) {
              assert.ok(
                isNonEmptyString(item[key]),
                `${s.year}/${item.id ?? '?'}: ${key} must be a non-empty string`,
              );
            }
          }
        }
      });

      it('has unique section labels (used as React keys)', () => {
        assert.deepEqual(duplicates(sections.map((s) => s.year)), []);
      });

      it('has unique item ids within each section (used as React keys)', () => {
        for (const s of sections) {
          assert.deepEqual(
            duplicates(s.items.map((i) => i.id)),
            [],
            `section "${s.year}" repeats an item id`,
          );
        }
      });

      it('does not repeat an identical entry inside a section', () => {
        for (const s of sections) {
          const keys = s.items.map((i) => `${i.title}\u0000${i.body}`);
          assert.deepEqual(
            duplicates(keys),
            [],
            `section "${s.year}" repeats an identical entry`,
          );
        }
      });
    });
  }
});
