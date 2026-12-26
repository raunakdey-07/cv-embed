# Changelog

Versions are the SDK version, `CVEmbed.version`. The wire protocol has its own
number; see [`docs/RELEASING.md`](docs/RELEASING.md).

## Unreleased (2.2.0)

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
- Printing the builder or an embed prints the CV instead of the editor.

### Changed

- `sdk.js` is 9.5 kB gzipped, down from 20.4 kB.
- PDFs use the font you picked, instead of swapping it for Helvetica.
- An embed is just the paper, with no dark frame around it.
- Fonts come from this site. No visit is reported to a font host.
- Exported files carry the person's name as author and title.
- Other sites can no longer put the builder in a frame. Embeds are unaffected.
