import { Fragment, type ReactNode } from 'react'
import { Document, Link, Page, StyleSheet, Text, View, pdf } from '@react-pdf/renderer'
import {
  getRenderableSectionIds,
  hasAccomplishmentItem,
  hasActivityItem,
  hasCertificationItem,
  hasEducationItem,
  hasExperienceItem,
  hasProjectItem,
  hasPublicationItem,
  hasVolunteeringItem,
} from '../lib/contentChecks'
import { documentTitle, formatCertification, formatEducationDetail, formatEntryTitle, prepareForExport, SECTION_HEADINGS } from '../lib/exportText'
import { columnWidths, isWideSection, mayContinueOnNextPage, PAGE_WIDTH_PT, pageMetrics, type PageMetrics } from '../lib/pageMetrics'
import { assertPdfTextSupported } from '../lib/pdfText'
import { getSafeExternalUrl } from '../lib/url'
import { formatDateRangeByStyle, formatSingleDate } from '../lib/utils'
import type { Resume, ResumeSectionKey } from '../types/resume'
import { createLineBreaker, SLACK, type BreakLines } from './pageLines'
import { PDF_FONT_FAMILY } from './pdfFonts'

function createStyles(resume: Resume, metrics: PageMetrics) {
  const options = resume.meta.documentOptions
  const headingColor = options.accentColor || '#111111'
  const leftAligned = options.headerAlignment === 'left'
  const ruled = options.sectionHeadingStyle === 'rule'

  return StyleSheet.create({
    page: {
      padding: metrics.pagePadding,
      fontSize: metrics.fontSize,
      lineHeight: metrics.lineHeight,
      fontFamily: PDF_FONT_FAMILY[options.fontFamily],
    },
    header: {
      alignItems: leftAligned ? 'flex-start' : 'center',
      textAlign: leftAligned ? 'left' : 'center',
    },
    name: { fontSize: metrics.nameSize, marginBottom: metrics.nameGap, fontWeight: 700, color: headingColor },
    headerLine: { marginTop: metrics.headerGap, marginHorizontal: -SLACK, color: '#374151' },
    links: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: leftAligned ? 'flex-start' : 'center',
      gap: metrics.linkGap,
      marginTop: metrics.headerGap,
    },
    link: { color: headingColor, textDecoration: 'none' },
    columns: { flexDirection: 'row', gap: metrics.columnGap },
    section: {
      marginTop: metrics.sectionGap,
      paddingTop: metrics.sectionPadding,
      borderTopWidth: 1,
      borderTopStyle: 'solid',
      borderTopColor: '#e6e9f2',
    },
    heading: {
      fontSize: metrics.headingSize,
      fontWeight: 700,
      marginBottom: metrics.headingGap,
      paddingBottom: metrics.headingPadding,
      textTransform: ruled ? 'uppercase' : 'none',
      color: headingColor,
      borderBottomWidth: ruled ? 1 : 0,
      borderBottomStyle: 'solid',
      borderBottomColor: '#dfe4ea',
    },
    entry: { marginBottom: metrics.itemGap },
    row: { flexDirection: 'row', justifyContent: 'space-between', gap: metrics.rowGap },
    text: { marginRight: -SLACK },
    title: { fontWeight: 700, flexShrink: 0 },
    bold: { fontWeight: 700 },
    date: { color: '#4b5563', flexShrink: 0 },
    bullet: { marginLeft: metrics.bulletIndent, marginRight: -SLACK },
    skill: { marginBottom: metrics.textGap, marginRight: -SLACK },
  })
}

/** One job, degree, project and so on. Every section that has a list uses it. */
interface Entry {
  title: string
  date: string
  details?: ReactNode[]
  bullets?: string[]
}

function ResumePdfDocument({ resume, breakLines }: { resume: Resume; breakLines: BreakLines }) {
  const options = resume.meta.documentOptions
  const metrics = pageMetrics(options)
  const styles = createStyles(resume, metrics)
  const dates = (item: { startDate: string; endDate: string }) => formatDateRangeByStyle(item.startDate, item.endDate, options.dateStyle)
  const singleDate = (value: string) => formatSingleDate(value, options.dateStyle)
  const joined = (...parts: string[]) => parts.filter(Boolean).join(' • ')

  /** One section. In two columns, it needs to know how wide its own is. */
  const renderSection = (id: ResumeSectionKey, columnWidth?: number) => {
    const text = (value: string) => (value ? <Text style={styles.text}>{breakLines(value, { columnWidth })}</Text> : null)

    const bullet = (value: string, key: number) => (
      <Text key={key} style={styles.bullet}>
        {breakLines(`${options.bulletStyle === 'dash' ? '—' : '•'} ${value}`, { columnWidth, indent: metrics.bulletIndent })}
      </Text>
    )

    /** A web address, after a word that says what it is. */
    const address = (label: string, url: string, shown = url) => {
      const safeUrl = getSafeExternalUrl(url)
      const wrapped = breakLines(`${label}${shown}`, { columnWidth })
      if (!url) return null
      return safeUrl
        ? <Text style={styles.text}>{wrapped.slice(0, label.length)}<Link src={safeUrl} style={styles.link}>{wrapped.slice(label.length)}</Link></Text>
        : <Text style={styles.text}>{breakLines(`${label}${url}`, { columnWidth })}</Text>
    }

    /** The pieces of an entry that a page break may not cut: usually just one. */
    const entry = ({ title, date, details = [], bullets = [] }: Entry): ReactNode[] => {
      const points = bullets.filter(Boolean).map(bullet)
      const together = mayContinueOnNextPage(bullets) ? 1 : points.length
      const start = (
        <View style={points.length > together ? undefined : styles.entry}>
          <View style={styles.row}>
            <Text style={styles.title}>{breakLines(title, { columnWidth, beside: date, bold: true })}</Text>
            {date ? <Text style={styles.date}>{date}</Text> : null}
          </View>
          {details.map((detail, index) => <Fragment key={index}>{detail}</Fragment>)}
          {points.slice(0, together)}
        </View>
      )
      const others = points.slice(together)
      return [start, ...others.map((point, index) => (
        <View style={index === others.length - 1 ? styles.entry : undefined}>{point}</View>
      ))]
    }

    const skill = (label: string, names: string[]) => (names.length === 0 ? null : (
      <Text key={label} style={styles.skill}>
        <Text style={styles.bold}>{label}</Text>
        {breakLines(` ${names.join(', ')}`, { columnWidth, label })}
      </Text>
    ))

    const contents: Record<ResumeSectionKey, () => ReactNode[]> = {
      summary: () => [<Fragment key="summary">{text(resume.basics.summary)}</Fragment>],
      education: () => resume.education.filter(hasEducationItem).flatMap((item) => entry({
        title: item.institution,
        date: dates(item),
        details: [text(formatEducationDetail(item)), text(item.location)],
      })),
      experience: () => resume.experience.filter(hasExperienceItem).flatMap((item) => entry({
        title: formatEntryTitle(item.role, item.company),
        date: dates(item),
        details: [text(item.location)],
        bullets: item.bullets,
      })),
      projects: () => resume.projects.filter(hasProjectItem).flatMap((item) => entry({
        title: item.title,
        date: dates(item),
        details: [
          item.techStack.length > 0 ? text(`Tech: ${item.techStack.join(', ')}`) : null,
          address('Live: ', item.projectLink),
          address('Repo: ', item.repoLink),
        ],
        bullets: item.bullets,
      })),
      skills: () => [
        skill('Languages:', resume.skills.languages),
        skill('Frameworks:', resume.skills.frameworks),
        skill('Tools:', resume.skills.tools),
        skill('Other:', resume.skills.other),
      ].filter(Boolean),
      certifications: () => resume.certifications.filter(hasCertificationItem)
        .map((item, index) => bullet(formatCertification(item, singleDate(item.date)), index)),
      accomplishments: () => resume.accomplishments.filter(hasAccomplishmentItem).flatMap((item) => entry({
        title: item.title,
        date: dates(item),
        details: [text(joined(item.organization, item.location))],
        bullets: item.bullets,
      })),
      activities: () => resume.activities.filter(hasActivityItem).flatMap((item) => entry({
        title: formatEntryTitle(item.role, item.organization),
        date: dates(item),
        details: [
          text(item.location),
          getSafeExternalUrl(item.referenceUrl)
            ? address('', item.referenceUrl, 'Reference / Certificate')
            : address('Reference / Certificate: ', item.referenceUrl),
        ],
      })),
      volunteering: () => resume.volunteering.filter(hasVolunteeringItem).flatMap((item) => entry({
        title: formatEntryTitle(item.role, item.organization),
        date: dates(item),
        details: [text(item.location)],
        bullets: item.bullets,
      })),
      publications: () => resume.publications.filter(hasPublicationItem).flatMap((item) => entry({
        title: item.title,
        date: singleDate(item.date),
        details: [text(item.venue), address('', item.url)],
      })),
    }

    const [first, ...rest] = contents[id]()
    return (
      <View key={id} style={styles.section}>
        {/* A heading is never left alone at the foot of a page. */}
        <View wrap={false}>
          <Text style={styles.heading}>{SECTION_HEADINGS[id]}</Text>
          {first}
        </View>
        {rest.map((piece, index) => <View key={index} wrap={false}>{piece}</View>)}
      </View>
    )
  }

  const sections = getRenderableSectionIds(resume)
  const contact = joined(resume.basics.email, resume.basics.phone, resume.basics.location)
  const links = resume.basics.links.filter((link) => getSafeExternalUrl(link.url))
  const [wide, narrow] = columnWidths(PAGE_WIDTH_PT - 2 * metrics.pagePadding, metrics.columnGap)

  return (
    <Document title={documentTitle(resume)} author={resume.basics.name} creator="CV-Embed" producer="CV-Embed" language="en">
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          {resume.basics.name ? <Text style={styles.name}>{breakLines(resume.basics.name, { size: metrics.nameSize, bold: true })}</Text> : null}
          {resume.basics.headline ? <Text style={styles.headerLine}>{breakLines(resume.basics.headline)}</Text> : null}
          <Text style={styles.headerLine}>{breakLines(contact)}</Text>
          <View style={styles.links}>
            {links.map((link, index) => (
              <Link key={index} src={getSafeExternalUrl(link.url)} style={styles.link}>
                {breakLines(options.linkDisplay === 'url' ? link.url : link.label || link.url)}
              </Link>
            ))}
          </View>
        </View>
        {resume.meta.template === 'compact' ? (
          <View style={styles.columns}>
            <View style={{ width: wide }}>{sections.filter(isWideSection).map((id) => renderSection(id, wide))}</View>
            <View style={{ width: narrow }}>{sections.filter((id) => !isWideSection(id)).map((id) => renderSection(id, narrow))}</View>
          </View>
        ) : sections.map((id) => renderSection(id))}
      </Page>
    </Document>
  )
}

async function renderResumePdfBlob(resume: Resume): Promise<Blob> {
  const { breakLines, dispose } = await createLineBreaker(resume.meta.documentOptions)
  try {
    return await pdf(<ResumePdfDocument resume={resume} breakLines={breakLines} />).toBlob()
  } finally {
    dispose()
  }
}

export async function downloadResumePdf(resume: Resume, fileName: string): Promise<void> {
  const prepared = prepareForExport(resume)
  assertPdfTextSupported(prepared)
  const blob = await renderResumePdfBlob(prepared)
  const link = document.createElement('a')
  const url = URL.createObjectURL(blob)

  link.href = url
  link.download = fileName
  document.body.appendChild(link)
  link.click()
  link.remove()

  URL.revokeObjectURL(url)
}
