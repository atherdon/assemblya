/**
 * Documentation integrity tests for English, Ukrainian, and French.
 *
 * Run after npm ci:
 *   node --test tests/docs-integrity/docs-integrity.test.js
 *
 * Uses Node's built-in test runner and the YAML parser already installed
 * with Docusaurus. No build or additional dependencies are required.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createRequire } = require('node:module');

const root = path.resolve(__dirname, '../..');
const docusaurusRequire = createRequire(
  require.resolve('@docusaurus/plugin-content-docs'),
);
const yaml = docusaurusRequire('js-yaml');
const abs = (...parts) => path.join(root, ...parts);
const read = (...parts) => fs.readFileSync(abs(...parts), 'utf8');
const json = (file) => JSON.parse(read(file));
const config = require('../../docusaurus.config.js');
const sidebars = require('../../sidebars.js');

const locales = ['en', 'uk', 'fr'];
const translatedLocales = ['uk', 'fr'];
const docRoots = {
  en: 'docs',
  uk: 'i18n/uk/docusaurus-plugin-content-docs/current',
  fr: 'i18n/fr/docusaurus-plugin-content-docs/current',
};
// CI generates this English-only index; other locales use Docusaurus fallback.
const generatedIndex = 'pages-index.md';

const isRecord = (value) =>
  value !== null &&
  typeof value === 'object' &&
  !Array.isArray(value) &&
  !(value instanceof Date);
const text = (value) => typeof value === 'string' && value.trim().length > 0;

function walk(dir) {
  if (!fs.existsSync(abs(dir))) return [];
  return fs
    .readdirSync(abs(dir), { withFileTypes: true })
    .flatMap((entry) => {
      const file = path.posix.join(dir, entry.name);
      return entry.isDirectory() ? walk(file) : [file];
    })
    .sort();
}

const relativeFiles = (dir) =>
  walk(dir).map((file) => path.posix.relative(dir, file));

function parseDoc(source) {
  const normalized = source.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
  if (!/^---(?:\n|$)/.test(normalized)) {
    return { data: {}, body: normalized };
  }
  const match = normalized.match(/^---\n(?:([\s\S]*?)\n)?---(?:\n|$)/);
  if (!match) throw new Error('Unclosed frontmatter block');
  const parsed = yaml.load(match[1] || '');
  const data = parsed === undefined || parsed === null ? {} : parsed;
  if (!isRecord(data)) {
    throw new Error('Frontmatter must be a YAML mapping');
  }
  return { data, body: normalized.slice(match[0].length) };
}

const documents = Object.fromEntries(
  locales.map((locale) => {
    const entries = relativeFiles(docRoots[locale])
      .filter((file) => /\.mdx?$/.test(file))
      .map((file) => {
        const full = path.posix.join(docRoots[locale], file);
        let parsed;
        try {
          parsed = parseDoc(read(full));
        } catch (error) {
          parsed = {
            data: {},
            body: '',
            error: full + ': ' + error.message,
          };
        }
        return [file, { file, full, ...parsed }];
      });
    return [locale, new Map(entries)];
  }),
);

const docId = (doc) => doc.data.id ?? doc.file.replace(/\.mdx?$/, '');

function normalize(route) {
  return '/' + String(route).replace(/^\/+|\/+$/g, '');
}

function docSlug(doc) {
  if (text(doc.data.slug) && doc.data.slug.startsWith('/')) {
    return normalize(doc.data.slug);
  }
  const base = doc.file.replace(/\.mdx?$/, '');
  const defaultPath = base.replace(/(^|\/)(index|readme)$/i, '');
  if (text(doc.data.slug)) {
    return normalize(
      path.posix.join(path.posix.dirname(defaultPath), doc.data.slug),
    );
  }
  return normalize(defaultPath);
}

// Docusaurus serves the default-locale document when a translation is absent.
function effectiveDocs(locale) {
  return new Map(
    [...documents.en].map(([file, original]) => [
      file,
      documents[locale].get(file) ?? original,
    ]),
  );
}

function indexDocs(locale) {
  return new Map(
    [...effectiveDocs(locale).values()].map((doc) => [docId(doc), doc]),
  );
}

function collectSidebar() {
  const result = { docs: [], categories: [], generated: [], unknown: [] };
  for (const [sidebar, items] of Object.entries(sidebars)) {
    const visit = (item) => {
      if (typeof item === 'string') {
        result.docs.push({ sidebar, id: item });
      } else if (!isRecord(item)) {
        result.unknown.push(item);
      } else if (item.type === 'doc' || item.type === 'ref') {
        result.docs.push({ sidebar, id: item.id });
      } else if (item.type === 'category') {
        result.categories.push({ ...item, sidebar });
        if (item.link?.type === 'doc') {
          result.docs.push({ sidebar, id: item.link.id });
        }
        if (item.link?.type === 'generated-index' && item.link.slug) {
          result.generated.push(normalize(item.link.slug));
        }
        if (Array.isArray(item.items)) item.items.forEach(visit);
      } else if (item.type !== 'link' && item.type !== 'html') {
        result.unknown.push(item);
      }
    };
    if (Array.isArray(items)) items.forEach(visit);
    else result.unknown.push(items);
  }
  return result;
}

const sidebar = collectSidebar();

function duplicates(values) {
  const seen = new Set();
  const repeated = new Set();
  for (const value of values) {
    if (seen.has(value)) repeated.add(value);
    seen.add(value);
  }
  return [...repeated];
}

function docsRoute(slug) {
  return normalize(slug === '/' ? '/docs' : '/docs' + slug);
}

function routes(locale) {
  const result = new Set(['/']);
  for (const doc of effectiveDocs(locale).values()) {
    result.add(docsRoute(docSlug(doc)));
  }
  for (const slug of sidebar.generated) result.add(docsRoute(slug));
  for (const file of relativeFiles('src/pages')) {
    const match = file.match(/^(.+)\.(?:js|jsx|ts|tsx|md|mdx)$/);
    if (match) {
      result.add(normalize(match[1].replace(/(^|\/)index$/, '')));
    }
  }
  return result;
}

test('config defines English as default with Ukrainian and French locales', () => {
  assert.equal(config.i18n.defaultLocale, 'en');
  assert.deepEqual([...config.i18n.locales].sort(), [...locales].sort());
  assert.deepEqual(
    Object.keys(config.i18n.localeConfigs).sort(),
    [...locales].sort(),
  );
  for (const locale of locales) {
    const settings = config.i18n.localeConfigs[locale];
    assert.ok(text(settings.label), locale + ': missing language label');
    assert.equal(settings.htmlLang, locale);
  }
  const directories = fs
    .readdirSync(abs('i18n'), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
  assert.deepEqual(directories, [...translatedLocales].sort());
});

test('config keeps site URL, docs preset, media handling, and search consistent', () => {
  assert.ok(text(config.title));
  assert.ok(text(config.tagline));
  assert.equal(new URL(config.url).protocol, 'https:');
  assert.equal(config.baseUrl, '/assemblya/');
  assert.equal(config.projectName, 'assemblya');
  assert.equal(config.trailingSlash, false);
  assert.equal(config.onBrokenLinks, 'throw');
  assert.equal(config.markdown.hooks.onBrokenMarkdownLinks, 'warn');
  assert.equal(config.markdown.hooks.onBrokenMarkdownImages, 'warn');

  const classic = config.presets.filter(
    (preset) => Array.isArray(preset) && preset[0] === 'classic',
  );
  assert.equal(classic.length, 1);
  const options = classic[0][1];
  assert.equal(options.docs.sidebarPath, abs('sidebars.js'));
  assert.equal(options.docs.editLocalizedFiles, true);
  assert.equal(
    options.docs.editUrl,
    'https://github.com/' +
      config.organizationName +
      '/' +
      config.projectName +
      '/tree/main/',
  );
  assert.equal(options.blog, false);
  assert.ok(fs.statSync(options.theme.customCss).isFile());
  assert.equal(options.sitemap.filename, 'sitemap.xml');

  const searchPath = require.resolve('@easyops-cn/docusaurus-search-local');
  const search = config.themes.find(
    (theme) => Array.isArray(theme) && theme[0] === searchPath,
  );
  assert.ok(search, 'Local search theme is missing');
  assert.equal(search[1].indexDocs, true);
  assert.equal(search[1].docsRouteBasePath, '/docs');
  assert.equal(search[1].indexBlog, false);
});

test('config branding and social metadata reference existing static assets', () => {
  const assets = [
    config.favicon,
    config.themeConfig.image,
    config.themeConfig.navbar.logo.src,
  ];
  for (const asset of assets) {
    assert.ok(text(asset), 'Missing branding asset');
    assert.ok(
      fs.statSync(abs('static', asset.replace(/^\//, ''))).isFile(),
      asset,
    );
  }
  assert.ok(text(config.themeConfig.navbar.logo.alt));
  const metadata = config.themeConfig.metadata;
  assert.ok(Array.isArray(metadata) && metadata.length > 0);
  for (const item of metadata) {
    assert.ok(text(item.name) || text(item.property));
    assert.ok(text(item.content));
  }
  assert.deepEqual(
    duplicates(metadata.map((item) => item.name ?? item.property)),
    [],
  );
});

test('frontmatter parser accepts optional metadata and rejects malformed blocks', () => {
  assert.deepEqual(parseDoc('# Heading\n'), {
    data: {},
    body: '# Heading\n',
  });
  assert.deepEqual(parseDoc('---\r\ntitle: Hello\r\n---\r\nBody'), {
    data: { title: 'Hello' },
    body: 'Body',
  });
  assert.deepEqual(parseDoc('---\n---\nBody').data, {});
  assert.throws(() => parseDoc('---\ntitle: Hello'), /Unclosed/);
  assert.throws(() => parseDoc('---\n- item\n---\n'), /mapping/);
  assert.throws(() => parseDoc('---\ntitle: A\ntitle: B\n---\n'));
});

function categoryStructure(data) {
  return {
    position: data.position,
    collapsed: data.collapsed,
    linkType: data.link?.type,
    linkId: data.link?.id,
    linkSlug: data.link?.slug,
    linkHref: data.link?.href,
  };
}

for (const locale of locales) {
  test(locale + ': documentation exists and contains readable content', () => {
    assert.ok(fs.statSync(abs(docRoots[locale])).isDirectory());
    assert.ok(documents[locale].size > 0, locale + ': no documents');
    for (const doc of documents[locale].values()) {
      assert.equal(doc.error, undefined, doc.error);
      assert.ok(text(doc.body), doc.full + ': empty document body');
      const decoder = new TextDecoder('utf-8', { fatal: true });
      assert.doesNotThrow(
        () => decoder.decode(fs.readFileSync(abs(doc.full))),
        doc.full + ': invalid UTF-8',
      );
      assert.doesNotMatch(
        read(doc.full),
        /^(?:<{7}|>{7})(?: |$)/m,
        doc.full + ': unresolved merge conflict',
      );
    }
  });

  test(locale + ': frontmatter fields have valid types and values', () => {
    for (const { data, file, full } of documents[locale].values()) {
      for (const field of [
        'id',
        'title',
        'description',
        'sidebar_label',
        'slug',
      ]) {
        if (Object.hasOwn(data, field)) {
          assert.ok(
            text(data[field]),
            full + ': ' + field + ' must be nonempty text',
          );
        }
      }
      if (Object.hasOwn(data, 'sidebar_position')) {
        assert.ok(
          Number.isFinite(data.sidebar_position),
          full + ': sidebar_position must be a finite number',
        );
      }
      for (const field of [
        'draft',
        'unlisted',
        'sidebar_exclude',
        'hide_title',
      ]) {
        if (Object.hasOwn(data, field)) {
          assert.equal(typeof data[field], 'boolean', full + ': ' + field);
        }
      }
      for (const field of ['keywords', 'tags']) {
        if (Object.hasOwn(data, field)) {
          assert.ok(Array.isArray(data[field]), full + ': ' + field);
          assert.ok(data[field].every(text), full + ': ' + field);
        }
      }
      if (Object.hasOwn(data, 'slug')) {
        assert.match(data.slug, /^\//, full + ': expected an absolute slug');
        assert.doesNotMatch(
          data.slug,
          /\s|[?#]|\/\/|\/$/,
          full + ': malformed slug',
        );
      }
      // Legacy communication notes may rely on Docusaurus title fallback.
      if (!file.startsWith('communication/')) {
        assert.ok(text(data.title), full + ': missing title');
      }
    }
  });

  test(locale + ': document IDs and generated routes are unique', () => {
    const docs = [...effectiveDocs(locale).values()];
    assert.deepEqual(
      duplicates(docs.map(docId)),
      [],
      locale + ': duplicate document IDs',
    );
    assert.deepEqual(
      duplicates([...docs.map(docSlug), ...sidebar.generated]),
      [],
      locale + ': duplicate document or category routes',
    );
  });

  test(locale + ': every sidebar document reference resolves', () => {
    const docs = indexDocs(locale);
    assert.ok(sidebar.docs.length > 0);
    for (const { id } of sidebar.docs) {
      assert.ok(text(id), locale + ': sidebar item without a document ID');
      assert.ok(docs.has(id), locale + ': missing sidebar document ' + id);
      assert.notEqual(docs.get(id).data.draft, true, locale + ': draft ' + id);
    }
  });

  test(
    locale + ': navbar and footer internal links resolve to site routes',
    () => {
      const available = routes(locale);
      const { navbar, footer } = config.themeConfig;
      const links = [
        ...navbar.items,
        ...footer.links.flatMap((section) => section.items ?? []),
      ];
      for (const link of links) {
        if (link.to === undefined) continue;
        assert.ok(text(link.to));
        assert.ok(
          available.has(normalize(link.to.split(/[?#]/)[0])),
          locale + ': unresolved navigation link ' + link.to,
        );
      }
    },
  );

  test(
    locale + ': category metadata has valid values and document links',
    () => {
      const docs = indexDocs(locale);
      const categories = relativeFiles(docRoots[locale]).filter(
        (file) => path.posix.basename(file) === '_category_.json',
      );
      for (const file of categories) {
        const full = path.posix.join(docRoots[locale], file);
        const data = json(full);
        assert.ok(isRecord(data), full);
        if (Object.hasOwn(data, 'label')) assert.ok(text(data.label), full);
        if (Object.hasOwn(data, 'position')) {
          assert.ok(Number.isFinite(data.position), full + ': position');
        }
        if (Object.hasOwn(data, 'collapsed')) {
          assert.equal(typeof data.collapsed, 'boolean', full);
        }
        if (data.link) {
          assert.ok(
            ['doc', 'generated-index', 'link'].includes(data.link.type),
            full,
          );
          if (data.link.type === 'doc') {
            assert.ok(
              docs.has(data.link.id),
              full + ': missing ' + data.link.id,
            );
          }
          if (data.link.type === 'generated-index' && data.link.slug) {
            assert.match(data.link.slug, /^\//, full);
          }
          if (data.link.type === 'link') assert.ok(text(data.link.href), full);
        }
        if (locale !== 'en') {
          const original = path.posix.join(docRoots.en, file);
          assert.ok(
            fs.existsSync(abs(original)),
            full + ': no English category',
          );
          assert.deepEqual(
            categoryStructure(data),
            categoryStructure(json(original)),
            full + ': category structure differs from English',
          );
        }
      }
    },
  );
}

test('Ukrainian docs cover all English pages except the generated index', () => {
  const expected = [...documents.en.keys()].filter(
    (file) => file !== generatedIndex,
  );
  assert.deepEqual([...documents.uk.keys()].sort(), expected.sort());
});

test('French docs include getting-started content and support partial translation', () => {
  const gettingStarted = [...documents.en.keys()].filter((file) =>
    file.startsWith('getting-started/'),
  );
  assert.ok(gettingStarted.length > 0);
  for (const file of gettingStarted) {
    assert.ok(documents.fr.has(file), 'fr: missing ' + file);
  }
  assert.deepEqual(
    [...effectiveDocs('fr').keys()].sort(),
    [...documents.en.keys()].sort(),
  );
});

for (const locale of translatedLocales) {
  test(
    locale + ': translations match English pages and preserve their routes',
    () => {
      for (const [file, translated] of documents[locale]) {
        const original = documents.en.get(file);
        assert.ok(
          original,
          translated.full + ': no corresponding English page',
        );
        assert.equal(
          docId(translated),
          docId(original),
          translated.full + ': document ID differs',
        );
        assert.equal(
          docSlug(translated),
          docSlug(original),
          translated.full + ': localized route differs',
        );
        for (const field of ['sidebar_position', 'draft', 'unlisted']) {
          if (Object.hasOwn(translated.data, field)) {
            assert.deepEqual(
              translated.data[field],
              original.data[field],
              translated.full + ': ' + field + ' differs from English',
            );
          }
        }
      }
    },
  );
}

test('sidebar categories are labeled, nonempty, and free of repeated references', () => {
  assert.deepEqual(sidebar.unknown, []);
  assert.ok(Array.isArray(sidebars.docsSidebar));
  assert.ok(sidebars.docsSidebar.length > 0);
  for (const category of sidebar.categories) {
    assert.ok(text(category.label), 'Category without a label');
    assert.ok(Array.isArray(category.items), category.label);
    assert.ok(category.items.length > 0, category.label + ': empty category');
    if (Object.hasOwn(category, 'collapsed')) {
      assert.equal(typeof category.collapsed, 'boolean', category.label);
    }
    if (category.link) {
      assert.ok(
        ['doc', 'generated-index', 'link'].includes(category.link.type),
        category.label,
      );
      if (category.link.type === 'generated-index') {
        assert.ok(text(category.link.title), category.label);
        assert.match(category.link.slug, /^\/[^\s]*$/, category.label);
      }
    }
  }
  for (const name of Object.keys(sidebars)) {
    const ids = sidebar.docs
      .filter((doc) => doc.sidebar === name)
      .map((doc) => doc.id);
    assert.deepEqual(duplicates(ids), [], name + ': repeated documents');
  }
});

test('navigation connects the main documentation sections and enables locale switching', () => {
  assert.deepEqual(
    sidebars.docsSidebar.slice(0, 4).map((item) => item.label),
    ['Getting Started', 'Specifications', 'User Guide', 'Development'],
  );
  for (const section of [
    'getting-started',
    'specifications',
    'user-guide',
    'development',
  ]) {
    assert.ok(
      sidebar.docs.some(({ id }) => id.startsWith(section + '/')),
      'No sidebar documents for ' + section,
    );
  }
  const navbar = config.themeConfig.navbar.items;
  const sidebarLinks = navbar.filter((item) => item.type === 'docSidebar');
  assert.ok(sidebarLinks.length > 0);
  for (const item of sidebarLinks) {
    assert.ok(Object.hasOwn(sidebars, item.sidebarId), item.sidebarId);
  }
  assert.equal(
    navbar.filter((item) => item.type === 'localeDropdown').length,
    1,
  );
  for (const item of navbar) {
    assert.ok(['left', 'right'].includes(item.position));
  }
});

for (const locale of translatedLocales) {
  test(
    locale + ': translation dictionaries contain valid message objects',
    () => {
      const files = walk('i18n/' + locale).filter(
        (file) =>
          file.endsWith('.json') && !file.startsWith(docRoots[locale] + '/'),
      );
      assert.ok(files.includes('i18n/' + locale + '/code.json'));
      for (const file of files) {
        const data = json(file);
        assert.ok(isRecord(data), file);
        for (const [key, entry] of Object.entries(data)) {
          assert.ok(text(key), file + ': empty translation key');
          assert.ok(isRecord(entry), file + ': ' + key);
          assert.equal(typeof entry.message, 'string', file + ': ' + key);
          if (Object.hasOwn(entry, 'description')) {
            assert.equal(
              typeof entry.description,
              'string',
              file + ': ' + key + '.description',
            );
          }
        }
      }
    },
  );

  test(
    locale + ': sidebar and navigation translations match configured labels',
    () => {
      const expected = new Set(['version.label']);
      for (const category of sidebar.categories) {
        const prefix =
          'sidebar.' + category.sidebar + '.category.' + category.label;
        expected.add(prefix);
        if (category.link?.type === 'generated-index') {
          expected.add(prefix + '.link.generated-index.title');
          expected.add(prefix + '.link.generated-index.description');
        }
      }
      const translations = json(
        'i18n/' + locale + '/docusaurus-plugin-content-docs/current.json',
      );
      for (const [key, entry] of Object.entries(translations)) {
        assert.ok(
          expected.has(key),
          locale + ': stale sidebar translation ' + key,
        );
        assert.ok(text(entry.message), locale + ': empty translation ' + key);
      }
      for (const category of sidebars.docsSidebar) {
        const key = 'sidebar.docsSidebar.category.' + category.label;
        assert.ok(
          Object.hasOwn(translations, key),
          locale + ': missing translation ' + key,
        );
      }

      const { navbar, footer } = config.themeConfig;
      const footerLinks = footer.links.flatMap(
        (section) => section.items ?? [],
      );
      const expectedNavigation = {
        navbar: new Set([
          'title',
          'logo.alt',
          ...navbar.items
            .filter((item) => item.label)
            .map((item) => 'item.label.' + item.label),
        ]),
        footer: new Set([
          'copyright',
          ...footer.links
            .filter((section) => section.title)
            .map((section) => 'link.title.' + section.title),
          ...footerLinks
            .filter((item) => item.label)
            .map((item) => 'link.item.label.' + item.label),
        ]),
      };
      for (const name of ['navbar', 'footer']) {
        const localized = json(
          'i18n/' + locale + '/docusaurus-theme-classic/' + name + '.json',
        );
        assert.ok(Object.keys(localized).length > 0, locale + ': ' + name);
        for (const key of Object.keys(localized)) {
          // HTML footer entries use separate generated translation keys.
          if (name === 'footer' && key.startsWith('link.item.html.')) continue;
          assert.ok(
            expectedNavigation[name].has(key),
            locale + ': unknown ' + name + ' translation ' + key,
          );
        }
      }
    },
  );
}
