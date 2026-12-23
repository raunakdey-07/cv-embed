import { Font } from '@react-pdf/renderer'
import azeretBold from '@fontsource/azeret-mono/files/azeret-mono-latin-700-normal.woff?url'
import azeretRegular from '@fontsource/azeret-mono/files/azeret-mono-latin-400-normal.woff?url'
import bricolageBold from '@fontsource/bricolage-grotesque/files/bricolage-grotesque-latin-700-normal.woff?url'
import bricolageRegular from '@fontsource/bricolage-grotesque/files/bricolage-grotesque-latin-400-normal.woff?url'
import instrumentRegular from '@fontsource/instrument-serif/files/instrument-serif-latin-400-normal.woff?url'
import syneBold from '@fontsource/syne/files/syne-latin-700-normal.woff?url'
import syneRegular from '@fontsource/syne/files/syne-latin-400-normal.woff?url'
import type { DocumentOptions } from '../types/resume'

// Only the Latin file of each family, on purpose. The "latin-ext" files carry
// the same internal font name, and the PDF writer treats two fonts with one name
// as the same font. The page looks right, but copied text comes out scrambled
// ("PQRST" as "PQŐST"), which is what an applicant tracking system would read.
// tests/e2e/pdf-content.spec.ts reads every supported character back.
const EMBEDDED: Array<{ family: string; regular: string; bold: string }> = [
  { family: 'Bricolage Grotesque', regular: bricolageRegular, bold: bricolageBold },
  { family: 'Syne', regular: syneRegular, bold: syneBold },
  { family: 'Azeret Mono', regular: azeretRegular, bold: azeretBold },
  // Instrument Serif has one weight, in the preview too.
  { family: 'Instrument Serif', regular: instrumentRegular, bold: instrumentRegular },
]

for (const { family, regular, bold } of EMBEDDED) {
  Font.register({
    family,
    fonts: [
      { src: regular, fontWeight: 400 },
      { src: bold, fontWeight: 700 },
    ],
  })
}

// The engine would split "PostgreSQL" into "Post-gresql". Nobody typed that hyphen,
// and an applicant tracking system would not find the word.
Font.registerHyphenationCallback((word) => [word])

/** Helvetica and Times are built into every PDF reader, so they are not embedded. */
export const PDF_FONT_FAMILY: Record<DocumentOptions['fontFamily'], string> = {
  satoshi: 'Bricolage Grotesque',
  inter: 'Bricolage Grotesque',
  clash: 'Syne',
  spacegrotesk: 'Azeret Mono',
  instrumentserif: 'Instrument Serif',
  helvetica: 'Helvetica',
  times: 'Times-Roman',
}
