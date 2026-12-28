# Next-cycle execution plan

Snapshot: 2026-12-29, `main` at `c356456`. This is a maintainer plan stored in `plans/`, outside `docs/`, so it is not part of the Docusaurus sidebar or the public docs. It proposes work for Arthur to approve; nothing below has been merged or started as part of this plan.

## 1. Current state snapshot

- **Default branch:** `main` of `atherdon/assemblya` (the upstream repository; `LLazyEmail/assemblya` is its fork). The last commit on `main` is from 2026-12-06. `.github/CODEOWNERS` assigns all paths to `@atherdon`, and `main` has no branch protection.
- **Locales:** `docusaurus.config.js` builds English (`en`, default), Ukrainian (`uk`) and French (`fr`). Broken links fail the build (`onBrokenLinks: 'throw'`); broken Markdown links and Markdown images are set to `'warn'`.
- **Build health:** a local `npm run build` on Node 24.24.0 passed and generated `build/`, `build/uk/` and `build/fr/`. It printed 78 warning lines, all from the cheap-steal pages: `docs/development/competitors/steel-hornets/cheap-steal/readme.md` and its Ukrainian copy reference `/img/hornets/cheap/steel-hornets-cheap-steal-img2.jpg` to `img13`, which were never committed, and `img1` has an unreadable image header. These files are tracked in issue #105 and allowlisted in `scripts/build-image-allowlist.txt`.
- **Other local checks:** `npm run typecheck`, `npm run lint` and `npm run format:check` passed. `npm run check:build-images` reported 0 failures (31 allowlist entries, 57 allowlisted hits). `npm run check:images` (advisory) reported 24 missing image references, all cheap-steal `img2`–`img13` in the English and Ukrainian pages. `npm run check:i18n` (advisory) reported 0 English-only and 0 Ukrainian-only pages; it compares `docs/` with `i18n/uk/` only, not French.
- **Translation coverage:** `docs/` has 32 Markdown files, `i18n/uk/` has 31, and `i18n/fr/` has 8 translated pages. Issue #56 lists Ukrainian pages that still need translation.
- **Link check:** the scheduled run on 2026-12-28 concluded success but reported 285 errors out of 889 links. 245 are root-relative links such as `/img/...` that lychee cannot resolve because `.github/workflows/link-check.yml` does not pass the reusable workflow's `docusaurus-root` input. The caller also does not pass `config-file`, so `.lychee.toml` is not loaded. The remaining 40 are 23 HTTP 404s for images hosted at `raw.githubusercontent.com/atherdon/fuck-ecoflow/.../static/img/houdini/` (in the Ukrainian `butterfly-case` and `houdini` pages) and 17 AliExpress `302` redirects in the English, Ukrainian and French `user-guide/orders` pages.
- **Sidebar:** `sidebars.js` defines one explicit `docsSidebar`. Three docs are not listed in it: `docs/communication/owl/1.md`, `docs/communication/report.md` and `docs/development/competitors/rm.md` (plus the generated `docs/pages-index.md`). They stay reachable by URL and are listed in `docs/pages-index.md`.
- **Placeholder links:** `docusaurus.config.js` has 10 `href: '#'` / `href="#"` social and support links in the navbar and footer, and the Email links use an empty `mailto:`. Issue #44 notes the same placeholders.
- **CI:** 14 workflow files. The reusable-workflow and composite-action calls use `LLazyEmail/documentation-actions` at `@v2`, with `node-version: '26'`. Pull-request checks are Test deployment (build), Build image check, Format check, Typecheck, Markdown lint, Link check, Missing images check, i18n sync check and CodeQL. `changelog.yml` and `docs-index.yml` regenerate `CHANGELOG.md` and `docs/pages-index.md` on `main`.
- **Auto-rebase:** `atherdon/assemblya` still calls `LLazyEmail/documentation-actions@v2`, specifically `LLazyEmail/documentation-actions/.github/workflows/reusable-auto-rebase.yml@v2` in `.github/workflows/auto-rebase-prs.yml`. It runs every six hours and on manual dispatch, with `merge-fallback`, `resolve-deleted-on-main`, `fail-on-conflict: false`, `conflict-label: has-conflicts`, `fail-on-skipped-conflicts: true`, `report-failing-checks: true`, `failing-checks-label: checks-failing` and `delegate-bot-rebase: true`. The latest scheduled run (2026-12-28) succeeded and reported "No update required (state: clean)" for all 8 open PRs. The repository has no Actions secrets, so the `AUTO_REBASE_TOKEN` reminder in issue #124 is still open; without that token, failing-check names are not reported and bot updates do not re-trigger PR workflows.
- **Stale repository notes:** `README.md`, `AGENTS.md` and `CONTRIBUTING.md` describe this repository as the `LLazyEmail/assemblya` working fork, and `CONTRIBUTING.md` says not to open PRs against `atherdon/assemblya` unless asked. In `docusaurus.config.js`, `organizationName` is `LLazyEmail`, and the `editUrl` and navbar/footer GitHub links point to `LLazyEmail/assemblya`.
- **Open issues:** 44, including the Renovate dependency dashboard (#6), which lists the five open Renovate PRs.
- **Branches without an open PR:** `perf/competitors-images-steel-hornets` (PRs #101 and #121 closed), `cursor/fix-broken-images-f366` (PR #7 closed) and `update/navbar-frontmatter` (PR #16 closed) still have commits not in `main`. All other non-`main` branches belong to merged or open PRs.

## 2. Open PR merge order and overlap audit

There are 8 open PRs. All target `main`, all are `MERGEABLE` / `CLEAN`, all are 0 commits behind `main`, and none has reviews or comments.

| Order | PR                                                     | Change                                                                          | Draft | Changed files                                                                                                                                    | CI       |
| ----- | ------------------------------------------------------ | ------------------------------------------------------------------------------- | ----- | ------------------------------------------------------------------------------------------------------------------------------------------------ | -------- |
| 1     | [#134](https://github.com/atherdon/assemblya/pull/134) | fix(timeline): drop duplicated Vampire entry and add site data tests            | yes   | `.github/workflows/site-data-tests.yml`, `src/data/timeline.en.json`, `src/data/timeline.fr.json`, `tests/README.md`, `tests/site-data.test.mjs` | 6 passed |
| 2     | [#133](https://github.com/atherdon/assemblya/pull/133) | test(scripts): add node:test unit tests and fix nested paths in i18n sync check | yes   | `.github/workflows/script-tests.yml`, `scripts/check-i18n-sync.mjs`, `scripts/test/*` (6 files)                                                  | 7 passed |
| 3     | [#132](https://github.com/atherdon/assemblya/pull/132) | docs: document root legacy artifacts (`junk/`, patch, impact-effort notes)      | yes   | `AGENTS.md`, `README.md`                                                                                                                         | 7 passed |
| 4     | [#131](https://github.com/atherdon/assemblya/pull/131) | chore(deps): update node.js to v26.15.1 (also `@types/node` 26.6.12)            | no    | `.nvmrc`, `package-lock.json`, `package.json`                                                                                                    | 9 passed |
| 5     | [#135](https://github.com/atherdon/assemblya/pull/135) | chore(deps): update dependency typescript to ^7.1.2                             | no    | `package-lock.json`, `package.json`                                                                                                              | 9 passed |
| 6     | [#130](https://github.com/atherdon/assemblya/pull/130) | chore(deps): update dependency eslint to ^10.17.0                               | no    | `package-lock.json`, `package.json`                                                                                                              | 9 passed |
| 7     | [#129](https://github.com/atherdon/assemblya/pull/129) | chore(deps): update dependency prettier to ^3.10.3                              | no    | `package-lock.json`, `package.json`                                                                                                              | 9 passed |
| 8     | [#126](https://github.com/atherdon/assemblya/pull/126) | chore(deps): update dependency @types/react to ^19.3.4                          | no    | `package-lock.json`, `package.json`                                                                                                              | 9 passed |

**File overlap:**

- #134, #133 and #132 share no files with each other or with any Renovate PR, so they can merge in any order.
- The five Renovate PRs (#131, #135, #130, #129, #126) all change `package.json` and `package-lock.json`. After each one merges, the others fall behind; auto-rebase asks Renovate to rebase its own PRs (`delegate-bot-rebase: true`), so merge them one at a time and wait for the next one to be updated and green.
- #134 is a user-facing fix: `src/data/timeline.en.json` and `src/data/timeline.fr.json` on `main` still list timeline item id `2024-3` twice.
- #132 touches `README.md` and `AGENTS.md`, which later documentation PRs (M3.3, M4) also touch, so it should merge before them.

## 3. Next-cycle execution milestones

Open new work as small draft PRs, one purpose each. Keep existing content in place, keep English and Ukrainian in sync, and run the build for all three locales before asking for review.

### M1 — Clear the open PRs

- Mark #134, #133 and #132 ready for review and merge them in that order.
- Merge the Renovate PRs one at a time: #131, #135, #130, #129, #126, waiting for each next PR to be rebased and green.
- After the queue is clear, run `npm run build`, `npm run check:i18n` and `npm run check:build-images` on `main`.

### M2 — Docs, sidebar and link integrity

- **M2.1 — Link-check configuration (one PR):** in `.github/workflows/link-check.yml`, pass `docusaurus-root: .` and `config-file: .lychee.toml` to the reusable link-check workflow, so root-relative links resolve and the existing `.lychee.toml` is used. Then re-run the link check and record which errors remain.
- **M2.2 — Broken external images (one PR, merge after M2.1):** the 23 HTTP 404 image links to `raw.githubusercontent.com/atherdon/fuck-ecoflow` in the Ukrainian `butterfly-case` and `houdini` pages. Where the same image exists in this repository's `static/`, point the link at the local file; otherwise list the missing files for Arthur. Do not invent replacements.
- **M2.3 — Sidebar listing (one PR):** decide with Arthur whether `docs/communication/owl/1.md`, `docs/communication/report.md` and `docs/development/competitors/rm.md` should appear in `sidebars.js`. If yes, add them without moving files or changing URLs.
- **M2.4 — Placeholder links (one PR):** replace the `#` social/support links and empty `mailto:` links in `docusaurus.config.js` once Arthur supplies the real URLs and address; until then, leave them unchanged.

### M3 — Maintainer documentation and repository links

- **M3.1 — Repository links (one PR):** if Arthur agrees, point `organizationName`, `editUrl` and the navbar/footer GitHub links in `docusaurus.config.js` to `atherdon/assemblya`.
- **M3.2 — French sync check (one PR):** extend `scripts/check-i18n-sync.mjs` with an advisory French comparison, keeping the current Ukrainian output unchanged. Merge after #133, which changes the same script.
- **M3.3 — Maintainer notes (one PR, merge after #132):** annotate `README.md`, `AGENTS.md` and `CONTRIBUTING.md` to say that `atherdon/assemblya` is the upstream repository, keeping the existing text, and mention this plan so maintainers can find it.

### M4 — Optional auto-rebase alignment

- **M4.1 — One PR:** switch only `.github/workflows/auto-rebase-prs.yml` from `LLazyEmail/documentation-actions/.github/workflows/reusable-auto-rebase.yml@v2` to `LLazyEmail/pr-rebase/.github/workflows/reusable-auto-rebase.yml`, which the LLazyEmail repositories use. The `pr-rebase` workflow declares every input this caller sets (`pr-numbers`, `rebase-conflicts`, `merge-fallback`, `resolve-deleted-on-main`, `fail-on-conflict`, `conflict-label`, `fail-on-skipped-conflicts`, `report-failing-checks`, `failing-checks-label`, `delegate-bot-rebase`). Keep the schedule and the current inputs, confirm this personal repository can call the LLazyEmail workflow, then run a manual dispatch and inspect the result.
- Arthur can separately add `AUTO_REBASE_TOKEN` to close issue #124.

### Deferred

- Missing or corrupt images (#105, #53, #71): blocked on Arthur supplying the original files; no replacements are invented.
- Ukrainian translations still pending (#54, #55, #56): content work for a Ukrainian reader.
- Closed-PR branches (`perf/competitors-images-steel-hornets`, `cursor/fix-broken-images-f366`, `update/navbar-frontmatter`): review before any cleanup; nothing is deleted without Arthur's approval.
- Older content and site issues (#15–#80) are outside this cycle unless Arthur picks them.

## 4. Open decisions for Arthur

1. **Merge queue:** mark #134, #133 and #132 ready and merge them, then the Renovate PRs #131, #135, #130, #129 and #126 one at a time?
2. **Link check:** wire `docusaurus-root` and `.lychee.toml` into `link-check.yml`, and point broken `fuck-ecoflow` image links at local copies where they exist?
3. **Sidebar:** add the three unlisted docs (`communication/owl/1`, `communication/report`, `development/competitors/rm`) to `sidebars.js`?
4. **Repository links and notes:** point the site's GitHub links, `editUrl` and `organizationName` to `atherdon/assemblya`, and annotate the README/AGENTS/CONTRIBUTING fork notes?
5. **Auto-rebase:** migrate auto-rebase from `LLazyEmail/documentation-actions@v2` to `LLazyEmail/pr-rebase`?
