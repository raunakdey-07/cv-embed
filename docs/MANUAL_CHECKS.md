# Checks that need a person

The browser tests cover the rest. Do these before a release that touches the
part they are about.

- [ ] **A real iPhone, Safari.** Tapping a field does not zoom the page. The
      Edit/Preview bar is not hidden by the home indicator, and does not float
      over the keyboard. In Preview, a double tap zooms in on the lines that were
      tapped, and one finger moves the page sideways. An exported PDF of two pages
      breaks where the preview does. (Checked in WebKitGTK, the same engine, on
      2026-12-23. CI has Chromium and Firefox.)
- [ ] **A screen reader** (VoiceOver or NVDA). Adding an entry, exporting and an
      error are each announced once. Saving is announced as a state, not a clock.
- [ ] **Microsoft Word** opens an exported DOCX without a repair message.
      LibreOffice accepts more than Word does.
- [ ] **Printing from Safari and Firefox** gives only the CV. The tests can only
      print from Chromium.
- [ ] **An embed on a site you do not control**, such as a site builder, with a
      dark theme.
