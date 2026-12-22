# CV-Embed performance baseline

Measured against the production build on `vite preview`, Chromium 158 headless,
on a 2-core Linux container. Reproduce with:

```bash
npm run build
npm run preview -- --port 4173 &
npm run measure -- http://localhost:4173
```

These are numbers, not targets. Absolute values move with hardware; the point is
to have a before and after rather than a claim that something is "fast".

## Bundle sizes

| Chunk | Raw | Gzip | When it loads |
| --- | --- | --- | --- |
| `index` (app entry) | 121.32 kB | 33.82 kB | always |
| `react-vendor` | 232.65 kB | 74.67 kB | always |
| `index.css` | 31.07 kB | 6.61 kB | always |
| `EmbedPage` | 8.77 kB | 3.58 kB | `/embed/:id` only |
| `docxRenderer` | 351.10 kB | 101.16 kB | DOCX export only |
| `pdfRenderer` | 1,582.96 kB | 529.66 kB | PDF export only |
| `public/sdk.js` | | 9.53 kB | host pages that embed |

Each font file is 10 to 23 kB, and the browser asks only for the ones a page uses.

The resume schema uses `zod/mini`, in the app and in the SDK. Its checks are
functions that the bundler can drop. That took about 16 kB off the first visit,
and took `sdk.js` from 28.63 kB to under 10 kB. `npm run check:sdk` fails above
12 kB, or when the committed file stops matching a fresh build of `sdk/`.

## Latency

Measured 2026-12-22. Earlier figures are in the git history, from a different
machine, so compare only numbers taken on the same one.

| Measurement | Value |
| --- | --- |
| Builder first paint to interactive | 86 ms |
| Builder DOMContentLoaded | 121 ms |
| Builder keystroke reflected in preview | 70 ms |
| Builder export menu opens | 96 ms |
| Large resume load to first render | 263 ms |
| Large resume keystroke | 42 ms |
| Large resume section reorder | 64 ms |
| PDF export, first (includes renderer load) | 962 ms |
| PDF export, second (renderer already loaded) | 261 ms |
| DOCX export | 120 ms |
| Embed `render()` to `ready` | 374 ms |
| Embed `render()` to first height message | 382 ms |

The "large resume" fixture is 4 education entries, 6 roles with 4 bullets each,
5 projects, and 13 skills. Typing costs the same there as on an empty CV, so the
editor is not re-rendering more than it has to.

## Why the PDF numbers look the way they do

The slow first export is dominated by fetching and evaluating a 1.58 MB chunk
that the first visit never touches. The warm export is the actual work.
This is the deliberate trade: the builder pays nothing until someone asks for a
PDF. Verified on every first visit:

- 0 requests to `pdfRenderer` on a blank load
- the build fails if the production entry imports the PDF renderer eagerly
  (`scripts/check-production-build.mjs`)

## Bridge message volume

A large resume produces one or two height messages when it loads, and one more
whenever the frame is resized. The embed coalesces height publishing into
one message per animation frame and skips the frame when one is already queued,
so scrolling a tall resume does not flood the host.

## What was deliberately not changed

- **No virtualisation.** The largest realistic resume is a few hundred DOM
  nodes. Virtualising it would add complexity for no measured gain.
- **No memoisation of the preview.** Keystroke to preview is 42-70 ms. Splitting
  the render path would cost more in complexity than it returns.
