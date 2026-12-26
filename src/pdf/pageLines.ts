import { LAYOUT_PX_PER_PT, PAGE_WIDTH_PT, pageMetrics } from '../lib/pageMetrics'
import { wrapForPdf } from '../lib/pdfText'
import type { DocumentOptions } from '../types/resume'
import { PDF_FONT_FAMILY } from './pdfFonts'

interface Place {
  /** Points. Left out, the text has the whole width of the page. */
  columnWidth?: number
  /** Points between the edge of the column and the text. */
  indent?: number
  /** Text on the right of the same line, which takes its room first: a date. */
  beside?: string
  /** A bold label in front of the text, on the same line. */
  label?: string
  /** Points. The page's own text size when left out. */
  size?: number
  bold?: boolean
}

/** Returns the text with a line break wherever the preview starts a new line. */
export type BreakLines = (text: string, place?: Place) => string

/**
 * Points that every text box reaches past its column. The lines are already
 * broken, and one that is exactly full must not be broken again because the PDF
 * engine measures it a hair wider.
 */
export const SLACK = 4

/**
 * Helvetica and Times are part of every PDF reader and not part of the app, so a
 * device may show another font in their place. Width of "Hamburgefonstiv" at one
 * point, from the metrics that PDF readers use.
 */
const BUILT_IN: Record<string, { css: string; sampleWidth: number }> = {
  'Helvetica': { css: 'Helvetica, Arial, sans-serif', sampleWidth: 7.558 },
  'Times-Roman': { css: '"Times New Roman", Times, serif', sampleWidth: 6.999 },
}
const SAMPLE = 'Hamburgefonstiv'

const px = (points: number) => `${points * LAYOUT_PX_PER_PT}px`

/** Inserts a line break wherever the browser drew the next character lower. */
function readLines(node: Text): string {
  const text = node.data
  const range = document.createRange()
  let result = ''
  let line: number | null = null
  for (let index = 0; index < text.length; index += 1) {
    range.setStart(node, index)
    range.setEnd(node, index + 1)
    // Safari also reports where the character before it ended, without a width.
    const box = [...range.getClientRects()].filter((rect) => rect.width > 0).at(-1)
    if (box) {
      if (line !== null && box.top > line + box.height / 2 && !result.endsWith('\n')) {
        // The space at the end of a line is not drawn, so the break replaces it.
        result = result.endsWith(' ') ? `${result.slice(0, -1)}\n` : `${result}\n`
      }
      line = box.top
    }
    result += text[index]
  }
  return result
}

/**
 * Reads line breaks from the browser, in boxes built like the page in the preview.
 *
 * Left alone, the PDF engine balances whole paragraphs and squeezes the spaces to
 * fit one more word, so its lines end somewhere else than on screen. A line break
 * in the PDF only says where the next line starts. Copied text stays the same.
 *
 * The boxes have the page's own structure, not a computed width. Browsers round
 * each length, each in its own way, and on a line that is exactly full the last
 * fraction of a pixel decides whether one more word fits.
 */
export async function createLineBreaker(options: DocumentOptions): Promise<{ breakLines: BreakLines; dispose: () => void }> {
  const metrics = pageMetrics(options)
  const family = PDF_FONT_FAMILY[options.fontFamily]
  const builtIn = BUILT_IN[family]
  const css = builtIn?.css ?? `"${family}"`
  if (!builtIn) await Promise.all([400, 700].map((weight) => document.fonts.load(`${weight} 16px ${css}`)))

  const [page, column, row, box, side] = Array.from({ length: 5 }, () => document.createElement('div'))
  Object.assign(page.style, {
    position: 'absolute',
    top: '0',
    left: '0',
    width: px(PAGE_WIDTH_PT),
    padding: px(metrics.pagePadding),
    visibility: 'hidden',
    pointerEvents: 'none',
    fontFamily: css,
    fontSynthesis: 'none',
    lineHeight: '1.4',
    overflowWrap: 'anywhere',
    whiteSpace: 'pre-line',
    textRendering: 'geometricPrecision',
    // Out of the way of the page's own scroll width.
    contain: 'strict',
    overflow: 'hidden',
    height: '0',
  })
  row.style.columnGap = px(metrics.rowGap)
  Object.assign(side.style, { flex: 'none', whiteSpace: 'nowrap' })
  page.append(column)
  column.append(row)
  row.append(box, side)
  document.body.append(page)

  const layOut = (text: string, { columnWidth, indent = 0, beside = '', label = '', size = metrics.fontSize, bold }: Place = {}) => {
    page.style.fontSize = px(metrics.fontSize)
    column.style.width = columnWidth ? px(columnWidth) : ''
    row.style.display = beside ? 'flex' : 'block'
    Object.assign(box.style, { marginLeft: px(indent), fontSize: px(size), fontWeight: bold ? '700' : '400' })
    side.textContent = beside
    // A browser draws several spaces as one. A PDF would draw them all.
    const node = document.createTextNode(text.replace(/[ \t]+/g, ' '))
    box.replaceChildren(node)
    if (label) {
      const strong = document.createElement('strong')
      strong.textContent = label
      box.prepend(strong)
    }
    return node
  }

  // With a substitute font the lines would be wrong, so the PDF engine decides.
  // Kerning moves the width by up to 0.3%. Another font moves it by far more.
  let isSameFont = true
  if (builtIn) {
    layOut('', { beside: SAMPLE })
    const width = side.getBoundingClientRect().width / (metrics.fontSize * LAYOUT_PX_PER_PT)
    isSameFont = Math.abs(width / builtIn.sampleWidth - 1) < 0.005
  }

  return {
    breakLines: (text, place) => (isSameFont ? readLines(layOut(text, place)) : wrapForPdf(text)),
    dispose: () => page.remove(),
  }
}
