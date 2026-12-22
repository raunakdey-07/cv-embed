# CV-Embed

[![CI](https://github.com/raunakdey-07/cv-embed/actions/workflows/ci.yml/badge.svg)](https://github.com/raunakdey-07/cv-embed/actions/workflows/ci.yml)

Write a CV in the browser, export it to PDF or Word, and show it live on any
website with one script tag. No account and no server: the CV stays in your
browser until you share it.

**[Open the builder](https://cv-embed.vercel.app/builder)** ·
[See an embedded CV](https://cv-embed.vercel.app/example-host.html) ·
[Try the SDK](https://cv-embed.vercel.app/sdk-playground.html)

![The builder: the form on the left, the finished CV on the right](docs/images/builder.png)

## What it does

- **Builder**: eleven kinds of content, a live preview, section order and
  visibility, and checks that point at what is missing.
- **Export**: PDF, Word and JSON. PDF export stops with a clear message when its
  fonts cannot show a character. Word handles every script.
- **Links**: the whole CV travels inside the link, after the `#`, which browsers
  never send to the server. Anyone with the link can read it.
- **Embeds**: a plain iframe, or a 9.6 kB SDK that sizes the frame, replaces the
  CV, and reports what the reader does.

## How it is built

React 19, TypeScript, Vite and zod. Deployed as static files.

- [Architecture](docs/ARCHITECTURE.md): how the parts fit, and the reasons
- [Message contract](docs/SDK_PROTOCOL.md): every event and command, and what is
  checked on each side
- [Performance](docs/PERFORMANCE.md): measured sizes and timings
- [Releasing](docs/RELEASING.md): what the build enforces, and version rules
- [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md) · [Changelog](CHANGELOG.md)

## Run it

Needs Node 22.18 or newer.

```bash
git clone https://github.com/raunakdey-07/cv-embed.git
cd cv-embed
npm ci
npm run dev
```

| Command | What it does |
| --- | --- |
| `npm run lint` | ESLint |
| `npm run build` | Type-checks, builds, then checks the shipped files |
| `npm run test:coverage` | Unit tests, with a coverage floor |
| `npm run test:e2e` | Browser tests: Chromium, phone-sized Chromium, Firefox. Put `E2E_TARGET=build` before it to test the last build |
| `npm run build:sdk` | Rebuilds `public/sdk.js` after a change in `sdk/` |
| `npm run measure` | Measures a running preview, for `docs/PERFORMANCE.md` |

## Embed a CV

```html
<script src="https://cv-embed.vercel.app/sdk.js"></script>
<div id="resume"></div>
<script>
  const embed = CVEmbed.render({
    target: '#resume',
    resumeData: { basics: { name: 'Ada Lovelace', headline: 'Programmer' } },
    events: {
      onReady: ({ score }) => console.log('ready, score', score),
      onError: ({ code, message }) => console.warn(code, message),
    },
  });

  // Safe straight away. Commands wait until the frame is listening.
  embed.send('setOptions', { showDownload: false });
</script>
```

The builder's **Embed** button writes this snippet, or a plain iframe, for the CV
you are editing. [`public/example-host.html`](public/example-host.html) is a
complete page that uses every command, and the tests run it.

To replace the CV later, use `embed.send('setResume', { resume })`. Do not send
it from `onReady` without a guard: replacing the CV fires `ready` again.

### All options

```ts
const embed = CVEmbed.render({
  target: '#resume-container',        // selector or element, required
  baseUrl: 'https://your-domain.com', // origin serving /embed/:id
  resumeData: {/* a CV-Embed document */},
  resumeId: 'ada',                    // optional name for this frame, returned in ready
  width: '100%',
  height: 1100,                       // starting height; autoHeight takes over
  title: 'Resume of Ada Lovelace',    // iframe title, used by screen readers
  theme: {
    primaryColor: '#3b5bdb',
    density: 'normal',                // 'normal' | 'compact'
    fontScale: 1,                     // 0.9 - 1.25
    radius: 8,                        // 4 - 14
  },
  options: {
    autoHeight: true,
    mode: 'preview',                  // 'preview' | 'guided' | 'edit'
    showDownload: true,
    disableDownload: false,
    debug: false,
    lockedTemplate: undefined,        // 'minimal' | 'compact'
    eventTargetOrigin: window.location.origin,
  },
  events: { /* see docs/SDK_PROTOCOL.md */ },
});

// Lifecycle
embed.isReady();                                   // has the frame handshaken?
// Replacing the document reloads the frame, so isReady() goes false until the
// new document handshakes. Transactional: a bad value throws and changes
// nothing. An update that resolves to the same URL does not reload.
embed.update({ resumeData: next });
embed.send('focusSection', { section: 'Projects' });
const report = ({ code, message }) => {};
embed.on('onError', report);                       // adds to the ones above
embed.off('onError', report);                      // or off('onError') for all
embed.destroy();
```

Notes:

- `baseUrl`: origin that serves the embed route. **Required unless `sdk.js` is loaded by a classic `<script>` tag.** The SDK captures its own origin at load time via `document.currentScript`, which is null when the file is bundled or evaluated. Without a resolvable origin the embed falls back to the host page origin and the frame loads a 404, so pass `baseUrl` explicitly whenever you load the SDK through a bundler.
- `options.autoHeight` (default `true`): auto-resize iframe based on embed content.
- `options.mode`: `preview | guided | edit`.
- `options.debug`: render integration diagnostics inside embed.
- `options.lockedTemplate`: lock render template to `minimal` or `compact`.
- `options.disableDownload`: force hide builder CTA.
- `options.eventTargetOrigin`: explicit `postMessage` target origin. The SDK defaults to the host page origin. Setting it to an origin other than the host page's makes the browser drop every event, so the bridge goes quiet with no error.
- `theme.fontScale`: scale resume typography (0.9 - 1.25).
- `theme.radius`: host border radius token (4 - 14).

`CVEmbed.version` is the SDK version. `CVEmbed.protocolVersion` is the message
format. A frame and a host on different formats are told so, and nothing is
guessed.

### Routes

| Path | Shows |
| --- | --- |
| `/`, `/builder` | The builder |
| `/builder#data=…` | The builder, with a CV from a link |
| `/embed/portable#data=…` | A CV to put in a frame |

`?data=` still works for old links, but it puts the CV in server logs.

## Formatting

| Option | Choices | Notes |
| --- | --- | --- |
| Accent Color | Any hex via color picker | Heading + link colors in preview/PDF/DOCX |
| Font | Bricolage Grotesque, Syne, Azeret Mono, Instrument Serif, Helvetica, Times | The PDF carries the same font. Word files use one that comes with Office: Calibri, Times New Roman or Consolas |
| Size | Small / Normal / Large | Body text scale in all outputs |
| Line Height | Tight / Normal / Relaxed | All outputs |
| Headings | Uppercase + Rule / Bold Titles / Minimal | All outputs |
| Bullets | Dot / Dash | All outputs |
| Dates | Range / Compact / Short / Numeric / ISO | All outputs; Short uses two-digit years |
| Template | Minimal / Compact | Preview, embeds and PDF. Word files stay in one column |
| Header Align | Center / Left | Preview and PDF/DOCX output |
| Density | Comfortable / Compact / Relaxed | Preview, embeds and PDF. Word files use the line height instead |
| Link Display | Short label / Full URL | Header links in all outputs |
| Visibility & Order | Per-section toggle + ↑↓ reorder | Form, nav, preview, and exports share one source of truth |

The preview shows the PDF's own A4 pages: the same lines, in the same places, on
the same pages. Tests compare the two.

Known gaps: PDF export covers Latin text only, and says so when a name needs
more. Word breaks lines and pages itself. On a device without Helvetica or Times,
the preview shows a similar font, and a line can end one word earlier or later.

## Deploy

On Vercel, use the Vite preset. `vercel.json` sets the security headers, and
`npm run preview` sends the same ones, so the browser tests cover them.

On another static host, copy the rules from `vercel.json`: the headers, and
`index.html` for every path that is not a file.

## License

[MIT](LICENSE)
