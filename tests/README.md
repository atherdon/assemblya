# Site data tests

Zero-dependency [`node:test`](https://nodejs.org/api/test.html) checks for the
locale JSON files in `src/data/` that power three standalone pages:

| Data files                          | Page        | Component                |
| ----------------------------------- | ----------- | ------------------------ |
| `src/data/faq.{en,uk,fr}.json`      | `/faq`      | `src/pages/faq.tsx`      |
| `src/data/team.{en,uk,fr}.json`     | `/about`    | `src/pages/about.tsx`    |
| `src/data/timeline.{en,uk,fr}.json` | `/timeline` | `src/pages/timeline.tsx` |

Each page picks the file for `i18n.currentLocale` (`uk`, `fr`, otherwise `en`),
so every locale needs its own copy of each file.

## Run

```bash
node --test 'tests/*.test.mjs'
```

No install beyond `npm ci` is needed; the tests only use Node built-ins.
CI runs the same command in `.github/workflows/site-data-tests.yml` whenever
`src/data/**`, `src/pages/**`, `static/img/about-us/**`, `tests/**` or the
workflow itself changes. No `package.json` script is required.

## Data model

- **FAQ**: an array of `{ id, question, answer }`. The `id` is the React key.
- **Team**: an array of `{ id, name, role, initials, image? }`. `image` is a
  path relative to `static/` (for example `img/about-us/Git.jpg`, with or
  without a leading `/`). When `image` is missing, the page shows the
  `initials` fallback instead of a portrait. `team.uk.json` currently has no
  images and fewer members than `team.en.json` / `team.fr.json`.
- **Timeline**: an array of sections `{ year, items: [{ id, title, body }] }`.
  `year` is the section label and React key; item `id`s are React keys within
  their section.

## What is checked

- `faq`, `team` and `timeline` files exist for `en`, `uk` and `fr`, and no
  unexpected JSON files sit in `src/data/`.
- Every entry has its required fields as non-empty strings.
- React keys are unique: FAQ ids, team member ids, timeline section labels,
  and timeline item ids within a section.
- No timeline section repeats an identical entry (same title and body). This
  catches copy-paste duplicates such as the repeated
  "July 2024 — The Vampire Arrives" entry that used to appear in
  `timeline.en.json` and `timeline.fr.json`.
- FAQ ids are the same, in the same order, across all three locales.
- Every team `image` points at a file that exists under `static/`.

The tests deliberately do **not** require the locales to have the same number
of team members or timeline sections: `timeline.uk.json` and `team.uk.json`
still hold placeholder content.
