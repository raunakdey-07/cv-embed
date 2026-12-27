import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { placeOnPages } from '../../lib/pageBreaks'
import { columnWidths, LAYOUT_PX_PER_PT, mayContinueOnNextPage, PAGE_HEIGHT_PT, PAGE_WIDTH_PT, pageMetrics } from '../../lib/pageMetrics'
import type { Resume } from '../../types/resume'
import { TemplateRenderer } from './TemplateRenderer'

const WIDTH = PAGE_WIDTH_PT * LAYOUT_PX_PER_PT
const HEIGHT = PAGE_HEIGHT_PT * LAYOUT_PX_PER_PT
/** The scale at which a point on the page is a point on the screen. */
const ACTUAL_SIZE = 4 / 3 / LAYOUT_PX_PER_PT
/** The desk between two sheets. */
const GAP = 18 * LAYOUT_PX_PER_PT

interface PaperBlock {
  /** What moves down when this part starts a new page. */
  element: HTMLElement
  last: Element
  /** Space above that moves with it. */
  gap: number
}

/** The pieces of an entry, as in the PDF: usually one, or one for each bullet. */
function findPieces(entry: HTMLElement): Array<Omit<PaperBlock, 'gap'>> {
  const bullets = [...entry.querySelectorAll('li')]
  // Without the bullet sign and its space.
  if (!mayContinueOnNextPage(bullets.map((bullet) => bullet.innerText.slice(2)))) return [{ element: entry, last: entry }]
  // The last piece includes the space below the entry, which has to fit as well.
  return bullets.map((bullet, index) => ({
    element: index === 0 ? entry : bullet,
    last: index === bullets.length - 1 ? entry : bullet,
  }))
}

/** What the PDF never cuts in half, in reading order. */
function findBlocks(column: Element, sectionGap: number): PaperBlock[] {
  return [...column.querySelectorAll('section')].flatMap((section) => {
    const [first, ...others] = [...section.querySelectorAll<HTMLElement>(':scope > p, :scope > .resume-item, .resume-skill-grid > p, :scope > ul > li')]
      .flatMap((element) => (element.classList.contains('resume-item') ? findPieces(element) : [{ element, last: element }]))
    // A heading moves together with the first thing under it.
    return [
      { element: section, last: first?.last ?? section, gap: sectionGap },
      ...others.map((piece) => ({ ...piece, gap: 0 })),
    ]
  })
}

/** The sizes of the PDF as CSS variables, so the paper is laid out the same way. */
function pageVariables(resume: Resume): CSSProperties {
  const metrics = pageMetrics(resume.meta.documentOptions)
  const [wideColumn, narrowColumn] = columnWidths(PAGE_WIDTH_PT - 2 * metrics.pagePadding, metrics.columnGap)
  return Object.fromEntries(Object.entries({ ...metrics, wideColumn, narrowColumn, pt: 1 }).map(([name, value]) => [`--${name}`, name === 'lineHeight' ? value : `${value * LAYOUT_PX_PER_PT}px`]))
}

interface CvPageProps {
  resume: Resume
  /** 'fit' shows the whole width of the page. 1 is its actual size. */
  zoom: 'fit' | number
  onPageCount?: (pages: number) => void
}

/**
 * The CV on A4 sheets, laid out at the size of the PDF and then scaled as a
 * picture. Text never wraps differently because a screen is narrow.
 */
export function CvPage({ resume, zoom, onPageCount }: CvPageProps) {
  const frameRef = useRef<HTMLDivElement>(null)
  const paperRef = useRef<HTMLDivElement>(null)
  const [frameWidth, setFrameWidth] = useState(0)
  const [pages, setPages] = useState(1)
  const [fontsReady, setFontsReady] = useState(false)

  useLayoutEffect(() => {
    const frame = frameRef.current
    if (!frame) return
    const observer = new ResizeObserver(() => setFrameWidth(frame.clientWidth))
    observer.observe(frame)
    setFrameWidth(frame.clientWidth)
    return () => observer.disconnect()
  }, [])

  // The zoomed desk is wider than the fitted one. ResizeObserver reports that a
  // frame later, and until then the page would be shown at the wrong size.
  useLayoutEffect(() => {
    const frame = frameRef.current
    if (frame) setFrameWidth(frame.clientWidth)
  }, [zoom])

  // Text is measured to find the page breaks, so it is measured again once the
  // font it will really use has arrived.
  useLayoutEffect(() => {
    let current = true
    void document.fonts.ready.then(() => { if (current) setFontsReady(true) })
    const onLoad = () => setFontsReady((value) => !value)
    document.fonts.addEventListener('loadingdone', onLoad)
    return () => {
      current = false
      document.fonts.removeEventListener('loadingdone', onLoad)
    }
  }, [])

  const scale = zoom === 'fit' ? Math.min(1.25 * ACTUAL_SIZE, frameWidth / WIDTH) : zoom * ACTUAL_SIZE

  useLayoutEffect(() => {
    const paper = paperRef.current
    if (!paper || !scale) return
    const { pagePadding, sectionGap } = pageMetrics(resume.meta.documentOptions)
    // The two columns of Compact continue on the next page on their own.
    const columns = paper.querySelectorAll('.resume-compact-column')
    const counts = [...(columns.length > 0 ? columns : [paper])].map((column) => {
      const blocks = findBlocks(column, sectionGap * LAYOUT_PX_PER_PT)
      for (const { element } of blocks) element.style.marginTop = ''
      const origin = paper.getBoundingClientRect().top
      const { pushes, pages: count } = placeOnPages(
        blocks.map(({ element, last, gap }) => ({
          top: (element.getBoundingClientRect().top - origin) / scale - gap,
          bottom: (last.getBoundingClientRect().bottom - origin) / scale,
        })),
        { height: HEIGHT, padding: pagePadding * LAYOUT_PX_PER_PT, gap: GAP },
      )
      blocks.forEach(({ element, gap }, index) => {
        if (pushes[index]) element.style.marginTop = `${gap + pushes[index]}px`
      })
      return count
    })
    setPages(Math.max(...counts))
  }, [resume, scale, fontsReady])

  useEffect(() => onPageCount?.(pages), [onPageCount, pages])

  const height = pages * HEIGHT + (pages - 1) * GAP

  return (
    <div className="cv-pages" ref={frameRef}>
      <div className="cv-pages-size" style={{ width: WIDTH * scale, height: height * scale }}>
        <div className="cv-pages-scale" style={{ width: WIDTH, height, transform: `scale(${scale})` }}>
          {Array.from({ length: pages }, (_, index) => (
            <div key={index} className="cv-sheet" style={{ top: index * (HEIGHT + GAP), height: HEIGHT }} />
          ))}
          <div ref={paperRef} className="cv-paper" style={pageVariables(resume)}>
            <TemplateRenderer resume={resume} />
          </div>
        </div>
      </div>
    </div>
  )
}
