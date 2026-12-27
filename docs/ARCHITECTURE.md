# Architecture

CV-Embed is a static site. There is no server, database or account. The browser
holds the CV, and links and files move it around.

```mermaid
flowchart LR
  subgraph site["CV-Embed (static files)"]
    builder["Builder<br/>src/app/builder"]
    embed["Embed page<br/>src/app/embed"]
    core["Schema and rules<br/>src/schema, src/lib"]
    out["PDF and DOCX<br/>loaded when asked for"]
  end
  store[("localStorage")]
  subgraph host["Someone else's page"]
    sdk["sdk.js"]
  end
  builder --> core
  embed --> core
  builder --> out
  builder <--> store
  builder -- "link with the CV after #" --> embed
  embed -- "Open in Builder" --> builder
  sdk <-- "validated messages" --> embed
```

| Path | Responsibility |
| --- | --- |
| `src/types`, `src/schema` | What a CV is, and what counts as an error or a warning |
| `src/lib` | Rules with no interface: normalising, dates, links, storage, export text |
| `src/app/builder` | The editor. `BuilderPage` lays it out; `useDraft` decides what is saved and when, and the other hooks and panels own one job each |
| `src/app/embed` | The read-only page that other sites frame |
| `src/components/templates` | A CV drawn as HTML, for the preview and the embed |
| `src/pdf`, `src/docx` | A CV written to a file |
| `sdk` | `protocol.ts` is the message contract, imported by both sides. `renderer.ts` is what hosts load |

## Decisions

### The CV travels inside the link

A server would need accounts, deletion requests and running costs to store other
people's personal data. Instead the CV is encoded after the `#`, which browsers
do not send in the request, so it never reaches server logs.

The cost: links are long, they cannot be revoked, and a changed CV needs a new
link. CVs beyond one million encoded characters are refused.

### Everything from outside goes through one function

Links, imported files, stored drafts and messages from a host all pass through
`normalizeResume`. It fills gaps from defaults, rejects wrong types and drops
unknown fields, so the rest of the code can rely on a complete `Resume`.

### A tab saves only the edits it made

Several tabs share one draft. A tab with no unsaved edits never writes, not even
while closing, and it follows what other tabs save. Two tabs being edited in the
same second is still last write wins. Merging was not worth its complexity for a
document with one author.

A CV from a link is not saved over an existing one until the person says so.

### The bridge fails closed

The SDK and the embed share one protocol version. A mismatch is reported and
nothing is guessed. Supporting several versions at once would need a test matrix
that this project has no reason to carry. The full contract is in
[`SDK_PROTOCOL.md`](SDK_PROTOCOL.md).

The SDK holds commands until the frame has sent its first event, because
browsers drop messages to a page that is not listening yet.

### The SDK is built with the site

`sdk.js` is made from `sdk/` during the Vite build (`scripts/sdk-plugin.ts`), and
the dev server makes a fresh one for each request. It used to be committed, which
meant that every update of Vite or zod failed until someone rebuilt the file by
hand. The build fails if the script loses a public function, or grows past 12 kB
gzipped.

### The PDF library loads on demand

It is over 1.2 MB, more than everything else combined. The build fails if the
first page imports it. Measurements are in [`PERFORMANCE.md`](PERFORMANCE.md).

### The preview is the page, not a picture of it

The preview, the PDF and the Word file are drawn by three renderers. Export has to
work without a server, and a PDF must hold real text that applicant tracking
systems can read, so a screenshot of the preview is no option.

Three things keep the preview and the PDF the same:

- `pageMetrics.ts` holds every size on the page. Both renderers read it.
- `CvPage.tsx` lays the CV out on A4 sheets, ten times larger than life, and then
  scales the result. A narrow screen makes the page smaller, and never wraps it
  differently. At that size, rounding to whole pixels does not matter. At the size
  of the screen, Safari lost two lines on a full page.
- `pageLines.ts` asks the browser where its lines end, and gives the PDF those
  line breaks. The PDF engine would choose others, and it hyphenates words.

`page-preview.spec.ts` exports PDFs and compares every line and page break with the
preview, on a desktop and on a phone. Word decides its own lines and pages, so
`cv-output.spec.ts` checks what a Word file says and not where it says it.

### Problems are data, not sentences

`validateResume` returns each problem with its section and a stable code. The
builder jumps to the field, and hosts receive the same list. Both used to search
the message text for a section name, and they disagreed.

### The site asks nobody else for anything

Fonts are served with the app. That keeps a reader's address from a font host,
lets the PDF use the same font as the screen, and allows a content security
policy with no outside sources and no inline code.

## Where the tests are

- **Unit tests** sit next to the rules they cover, with a coverage floor.
- **Browser tests** in `tests/e2e` cover screens, storage, frames and downloads.
  CI runs them against the built files in Chromium, a phone-sized Chromium and
  Firefox, with the headers of the live site.
- **Accessibility scans** (axe, WCAG 2.2 AA) run on every screen. What a scan
  cannot judge is in [`MANUAL_CHECKS.md`](MANUAL_CHECKS.md).
- `tests/e2e/sdk-contract.spec.ts` drives the built `sdk.js` against the real
  embed page, including forged and malformed messages.
