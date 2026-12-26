import type { DocumentOptions, ResumeSectionKey } from '../types/resume'

/** A4, in points, the unit of the PDF. */
export const PAGE_WIDTH_PT = 595.28
export const PAGE_HEIGHT_PT = 841.89
/**
 * The preview lays the page out ten times larger than this, and then scales it down
 * as a picture. Browsers round line heights and thin lines to whole pixels, each in
 * its own way: at the size of the screen, Safari loses two lines on a full page. At
 * this size, every line height below is a whole number.
 */
export const LAYOUT_PX_PER_PT = 10

const byDensity = <T>(density: DocumentOptions['density'], compact: T, comfortable: T, relaxed: T): T =>
  density === 'compact' ? compact : density === 'relaxed' ? relaxed : comfortable

/**
 * Every size on the page, in points. The PDF and the preview both read this, so
 * what someone sees while editing is what they get in the file.
 */
export function pageMetrics(options: DocumentOptions) {
  const { density, fontSize, lineHeight, sectionHeadingStyle } = options
  const pick = <T>(compact: T, comfortable: T, relaxed: T) => byDensity(density, compact, comfortable, relaxed)
  const small = fontSize === 'small'
  const ruled = sectionHeadingStyle === 'rule'

  return {
    pagePadding: pick(20, 24, 28),
    fontSize: small ? 9 : fontSize === 'large' ? 11 : 10,
    lineHeight: lineHeight === 'tight' ? 1.2 : lineHeight === 'relaxed' ? 1.6 : 1.4,
    nameSize: fontSize === 'large' ? pick(19, 20, 21) : pick(17, 18, 19),
    nameGap: pick(5, 6, 8),
    headerGap: pick(2, 3, 4),
    linkGap: 8,
    sectionGap: pick(10, 14, 16),
    sectionPadding: pick(6, 8, 10),
    headingSize: (sectionHeadingStyle === 'minimal' ? 9 : 10) + (small ? 0 : 1),
    headingGap: pick(3, 4, 5),
    headingPadding: ruled ? 2 : 0,
    rowGap: 8,
    /** Between the two columns of the Compact template. */
    columnGap: 16,
    itemGap: pick(3, 4, 5),
    bulletIndent: pick(6, 8, 10),
    textGap: pick(1, 2, 3),
  }
}

/**
 * An entry moves to the next page whole, unless its bullets are this long. Then it
 * may continue on the next page, between two bullets.
 */
export const mayContinueOnNextPage = (bullets: string[]) => bullets.join('').length > 1200

/** Compact puts what someone has done on the left, and everything else on the right. */
export const isWideSection = (id: ResumeSectionKey) => id === 'summary' || id === 'experience' || id === 'projects'

export function columnWidths(contentWidth: number, gap: number): [wide: number, narrow: number] {
  const wide = (contentWidth - gap) * 0.6
  return [wide, contentWidth - gap - wide]
}

export type PageMetrics = ReturnType<typeof pageMetrics>
