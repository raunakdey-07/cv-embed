# Contributing

## Set up

Node 22.18 or newer (`.nvmrc`). The build scripts import TypeScript directly,
which older versions cannot do.

```bash
npm ci
npm run dev
npx playwright install chromium firefox   # once, for the browser tests
```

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
- **A rebuilt SDK**, if `sdk/` or its dependencies changed: `npm run build:sdk`,
  then commit `public/sdk.js`. The build fails if you forget.
- **Measurements for performance claims**, recorded in `docs/PERFORMANCE.md`.
- **One subject per pull request**, titled like the existing ones:
  `fix(drafts): …`, `perf(sdk): …`, `docs: …`, `ci: …`, `deps: …`.

Changes to the messages between a host page and the embed have extra rules. They
are in [`docs/RELEASING.md`](docs/RELEASING.md).
