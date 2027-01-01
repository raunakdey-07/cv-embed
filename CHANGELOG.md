# Changelog

Versions are the SDK version, `CVEmbed.version`. The wire protocol has its own
number; see [`docs/RELEASING.md`](docs/RELEASING.md).

## Unreleased

### Fixed

- A link typed without `https://`, such as `linkedin.com/in/me`, works. It was left
  out of the preview and the PDF, and had no address in Word.
- Word leaves out a header link whose address cannot be read, as the PDF does.
- In some formats, the preview broke a page at a different line than the PDF, and
  after a page break it sat up to 5 points too high. Now every line is in the same
  place in both.
- The PDF states its language, and the format panel says that some resume scanners
  mix up the two columns of Compact.

## 2.3.0 (2026-12-27)

### Fixed

- A tab left open no longer overwrites newer edits made in another tab.
- Opening a shared link or importing a file no longer replaces your saved CV
  without asking. Both can be undone.
- When browser storage is full, the builder says so, and a reload keeps the
  latest edits instead of returning an old copy.
- A second unreadable draft is kept instead of deleted.
- SDK: commands sent straight after `render` are delivered. They were lost.
- SDK: a missing CV is reported as `resume-not-found`, and the frame sizes
  itself when the host then supplies one.
- Word files open even when pasted text contained hidden control characters.
- A page left open across a deployment offers a reload instead of going blank.
- A certification without an issuer no longer shows a stray dash.
- Very long CVs are refused when making a link, not when opening it.
- Dates in the Compact template no longer run off the paper.
- Size works at every density, and the SDK's `theme.fontScale` works at all.
- PDF and Word match the preview: heading case, link colours, bold skill names.
- A CV with an empty job title or school no longer prints "Role" or "Institution".
- "Fix next" works on a new CV, and goes to the exact field that is wrong.
- Custom link labels can start with a menu choice, such as "X-ray lab".
- Skills are kept when you leave the box, split on commas, and never repeated.
- Dates that cannot be read, or end before they start, are pointed out next to
  the field. `2024` and `06/2024` are read too.
- Long bullets are never cut off, and iPhones no longer zoom in on them.
- No interface text is smaller than 11 px.
- Long bullets no longer make the form wider than a phone.
- PDF: the lines around section headings are there, an entry is no longer cut in
  half between two pages, a heading never stands alone at the foot of a page, and
  words are not hyphenated.
- Line breaks typed into the summary show in the preview and in Word, not only in
  the PDF.
- Printing the builder or an embed prints the CV instead of the editor.
- An unreadable saved CV can be downloaded, and a replaced one can be brought back
  even after a reload.
- SDK: one handler that throws no longer stops the others, or the frame's sizing.

### Added

- SDK: `sectionFocus` carries a stable `key`, and `focusSection` accepts it.
- SDK: `issues` name their section and a stable `code`, instead of a guess from
  the text.

### Changed

- The preview shows the real A4 pages of the PDF, with the same line and page
  breaks, on every screen. On a phone, a double tap or "Read" shows it at full
  size, and Format opens with the page in view.
- The Compact template has two columns in the PDF too.
- A calmer look: one plain panel for each section, soft fields without outlines,
  and a highlight only on the field in use.
- The first visit loads 16 kB less script.
- A strict content security policy, with nothing inline and nothing from outside.
- The SDK playground shows a CV at once and follows its settings.
- SDK: `on` adds a handler. It used to replace the one that was there. `off` with
  no handler still removes them all.
- SDK: `resumeId` is only a name for the frame, returned in `ready`. It never
  loaded anything, although the documentation said so.
- `sdk.js` is 9.6 kB gzipped, down from 20.4 kB.
- The preview, the section tabs and Export stay on screen while the form scrolls.
- "Export PDF" is one labelled button at the top. Its arrow holds Word and JSON.
- On phones, Edit and Preview sit at the bottom of the screen, each keeps its
  place, and the Name field is visible without scrolling.
- Embed opens as a dialog that shows one snippet at a time.
- Messages float on screen. Errors stay until dismissed.
- One readiness score instead of two, with the next step in words.
- PDFs use the font you picked, instead of swapping it for Helvetica.
- An embed is just the paper, with no dark frame around it.
- `sdk.js` is built with the site and no longer committed. Building needs Node 26.
- Fonts come from this site. No visit is reported to a font host.
- Exported files carry the person's name as author and title.
- Other sites can no longer put the builder in a frame. Embeds are unaffected.
