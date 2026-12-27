# Contributing

## Set up

Node 26 (`.nvmrc`). CI uses the same version, and so does Vercel, through
`engines` in `package.json`. Change the two together.

```bash
npm ci
npm run dev
npx playwright install chromium firefox webkit   # once, for the browser tests
```

Playwright's WebKit does not start on every Linux, Fedora for example. There, name the
others: `npm run test:e2e -- --project=desktop-chromium --project=mobile-chromium
--project=firefox`. CI runs all four.

Start with [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md). It explains how the
pieces fit and why they are the way they are.

## Before opening a pull request

```bash
npm run lint
npm run build
npm run test:coverage
npm run test:e2e
```

Locally the browser tests use the dev server. CI runs them against the built
files. To do the same: `npm run build && E2E_TARGET=build npm run test:e2e`.

## What a change needs

- **A test that fails without it.** For a bug, write that test first.
- **The right kind of test.** Rules about data go in unit tests next to the code
  in `src/lib` and `src/schema`. Anything about screens, storage, frames or
  downloads goes in `tests/e2e`, in a real browser.
- **Measurements for performance claims**, recorded in `docs/PERFORMANCE.md`.
- **One subject per pull request**, titled like the existing ones:
  `fix(drafts): …`, `perf(sdk): …`, `docs: …`, `ci: …`, `deps: …`.

Changes to the messages between a host page and the embed have extra rules. They
are in [`docs/RELEASING.md`](docs/RELEASING.md).
