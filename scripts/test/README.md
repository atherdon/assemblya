# Script tests

Zero-dependency unit tests for the helper scripts in `scripts/`, written with
the built-in [`node:test`](https://nodejs.org/api/test.html) runner.

```bash
node --test 'scripts/test/*.test.mjs'
```

Use the quoted glob: on Node 24 a bare directory argument such as
`node --test scripts/test` is treated as a module path and fails with
`MODULE_NOT_FOUND`.

CI runs the same command in `.github/workflows/script-tests.yml` on Node 26
whenever `scripts/**` changes. No `package.json` script is needed.

## What is covered

| Test file                       | Script under test                  | Focus                                                                                                                                    |
| ------------------------------- | ---------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `check-i18n-sync.test.mjs`      | `scripts/check-i18n-sync.mjs`      | EN/UK path comparison, nested folders, `--strict`, generated `pages-index.md`, missing UK tree                                           |
| `check-missing-images.test.mjs` | `scripts/check-missing-images.mjs` | `/img/` and relative refs, external refs, hidden refs in HTML comments, `.mdx`, `--strict`                                               |
| `generate-docs-index.test.mjs`  | `scripts/generate-docs-index.mjs`  | table rows, title fallbacks, pipe escaping, skipped `_`/`.` entries, idempotence                                                         |
| `check-build-images.test.mjs`   | `scripts/check-build-images.mjs`   | magic-byte detection, missing/empty/LFS/corrupt files, allowlist, srcset, CSS `url()`, relative refs, base URL, exit codes, step summary |

`helpers.mjs` creates a temporary fixture directory per test and runs the script
as a child process inside it, so the real `docs/`, `i18n/`, `static/` and
`build/` trees are never modified. Scripts that locate the repository root from
their own file path (`generate-docs-index.mjs`, `check-build-images.mjs`) are
copied into `<fixture>/scripts/` first.

## Bug fixed alongside these tests

`check-i18n-sync.mjs` used to report nested pages relative to their own folder
(`docs/guide/a.md` was listed as `a.md`). A page that existed only as
`docs/guide/a.md` in English and only as `i18n/.../other/a.md` in Ukrainian
therefore looked in sync. Paths are now relative to the docs/i18n root; the
`nested pages keep their folder prefix` test fails on the old script and passes
on the fixed one. Current `main` content reports `0`/`0` either way.
