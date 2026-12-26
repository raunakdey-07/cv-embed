import {
  AlignmentType,
  BorderStyle,
  Document,
  ExternalHyperlink,
  Packer,
  Paragraph,
  TabStopType,
  TextRun,
  UnderlineType,
} from 'docx'
import {
  hasAccomplishmentItem,
  hasActivityItem,
  hasCertificationItem,
  hasEducationItem,
  hasExperienceItem,
  hasProjectItem,
  hasPublicationItem,
  hasVolunteeringItem,
  getOrderedSectionIds,
  isSectionVisible,
  sectionHasContent,
} from '../lib/contentChecks'
import { documentTitle, formatCertification, formatEducationDetail, formatEntryTitle, prepareForExport, SECTION_HEADINGS } from '../lib/exportText'
import { getSafeExternalUrl } from '../lib/url'
import { formatDateRangeByStyle, formatSingleDate } from '../lib/utils'
import type { Resume, ResumeSectionKey } from '../types/resume'

function toDocxFontFamily(fontFamily: Resume['meta']['documentOptions']['fontFamily']): string {
  if (fontFamily === 'times' || fontFamily === 'instrumentserif') {
    return 'Times New Roman'
  }
  if (fontFamily === 'spacegrotesk') {
    return 'Consolas'
  }
  return 'Calibri'
}

function toDocxFontSize(fontSize: Resume['meta']['documentOptions']['fontSize']): number {
  return fontSize === 'small' ? 20 : fontSize === 'large' ? 24 : 22
}

function toDocxLineSpacing(lineHeight: Resume['meta']['documentOptions']['lineHeight']): number {
  return lineHeight === 'tight' ? 280 : lineHeight === 'relaxed' ? 380 : 320
}

function toDocxAccent(accentColor: string): string {
  return accentColor.replace('#', '')
}

function sectionTitleText(sectionTitle: string, headingStyle: Resume['meta']['documentOptions']['sectionHeadingStyle']) {
  return headingStyle === 'rule' ? sectionTitle.toUpperCase() : sectionTitle
}

function sectionTitleParagraph(title: string, resume: Resume): Paragraph {
  const options = resume.meta.documentOptions
  const showRule = options.sectionHeadingStyle === 'rule'

  return new Paragraph({
    spacing: { before: 220, after: 100 },
    keepNext: true,
    keepLines: true,
    border: showRule
      ? {
          bottom: { color: 'DFE4EA', size: 6, style: BorderStyle.SINGLE },
        }
      : undefined,
    children: [
      new TextRun({
        text: sectionTitleText(title, options.sectionHeadingStyle),
        bold: true,
        size: toDocxFontSize(options.fontSize),
        color: toDocxAccent(options.accentColor),
        font: toDocxFontFamily(options.fontFamily),
      }),
    ],
  })
}

function rowParagraph(left: string, right: string, resume: Resume): Paragraph {
  const options = resume.meta.documentOptions
  const textSize = toDocxFontSize(options.fontSize)

  if (!right.trim()) {
    return new Paragraph({
      spacing: { after: 60 },
      keepLines: true,
      children: [
        new TextRun({ text: left, bold: true, size: textSize, font: toDocxFontFamily(options.fontFamily) }),
      ],
    })
  }

  return new Paragraph({
    tabStops: [{ type: TabStopType.RIGHT, position: 9020 }],
    spacing: { after: 60 },
    keepLines: true,
    children: [
      new TextRun({ text: left, bold: true, size: textSize, font: toDocxFontFamily(options.fontFamily) }),
      new TextRun({ text: `\t${right}`, size: textSize, color: '4B5563', font: toDocxFontFamily(options.fontFamily) }),
    ],
  })
}

function bodyParagraph(text: string, resume: Resume): Paragraph {
  const options = resume.meta.documentOptions
  const run = { size: toDocxFontSize(options.fontSize), font: toDocxFontFamily(options.fontFamily) }
  return new Paragraph({
    spacing: { after: 50, line: toDocxLineSpacing(options.lineHeight) },
    keepLines: true,
    // Word ignores a line break inside a run of text.
    children: text.split('\n').map((line, index) => new TextRun({ ...run, text: line, break: index > 0 ? 1 : 0 })),
  })
}

function labelledParagraph(label: string, text: string, resume: Resume): Paragraph {
  const options = resume.meta.documentOptions
  const run = { size: toDocxFontSize(options.fontSize), font: toDocxFontFamily(options.fontFamily) }
  return new Paragraph({
    spacing: { after: 50, line: toDocxLineSpacing(options.lineHeight) },
    keepLines: true,
    children: [new TextRun({ ...run, text: label, bold: true }), new TextRun({ ...run, text: ` ${text}` })],
  })
}

function linkParagraph(prefix: string, label: string, url: string, resume: Resume): Paragraph {
  const options = resume.meta.documentOptions
  const safeUrl = getSafeExternalUrl(url)
  if (!safeUrl) {
    return bodyParagraph(`${prefix}${label}`, resume)
  }

  return new Paragraph({
    spacing: { after: 50, line: toDocxLineSpacing(options.lineHeight) },
    children: [
      new TextRun({ text: prefix, size: toDocxFontSize(options.fontSize), font: toDocxFontFamily(options.fontFamily) }),
      new ExternalHyperlink({
        link: safeUrl,
        children: [
          new TextRun({
            text: label,
            size: toDocxFontSize(options.fontSize),
            color: toDocxAccent(options.accentColor),
            underline: { type: UnderlineType.SINGLE },
            font: toDocxFontFamily(options.fontFamily),
          }),
        ],
      }),
    ],
  })
}

function bulletParagraph(text: string, resume: Resume): Paragraph {
  const options = resume.meta.documentOptions

  if (options.bulletStyle === 'dash') {
    return new Paragraph({
      spacing: { after: 40, line: toDocxLineSpacing(options.lineHeight) },
      keepLines: true,
      indent: { left: 360 },
      children: [
        new TextRun({ text: `— ${text}`, size: toDocxFontSize(options.fontSize), font: toDocxFontFamily(options.fontFamily) }),
      ],
    })
  }

  return new Paragraph({
    spacing: { after: 40, line: toDocxLineSpacing(options.lineHeight) },
    keepLines: true,
    bullet: { level: 0 },
    children: [
      new TextRun({ text, size: toDocxFontSize(options.fontSize), font: toDocxFontFamily(options.fontFamily) }),
    ],
  })
}

function renderSections(resume: Resume): Paragraph[] {
  const options = resume.meta.documentOptions
  const dateValue = (startDate: string, endDate: string) => formatDateRangeByStyle(startDate, endDate, options.dateStyle)
  const singleDate = (value: string) => formatSingleDate(value, options.dateStyle)
  const sectionOrder = getOrderedSectionIds(resume)

  const shouldRender = (sectionId: ResumeSectionKey) => isSectionVisible(resume, sectionId) && sectionHasContent(resume, sectionId)

  const paragraphs: Paragraph[] = []

  for (const sectionId of sectionOrder) {
    if (sectionId === 'summary' && shouldRender('summary')) {
      paragraphs.push(sectionTitleParagraph(SECTION_HEADINGS.summary, resume), bodyParagraph(resume.basics.summary, resume))
      continue
    }

    if (sectionId === 'education' && shouldRender('education')) {
      paragraphs.push(sectionTitleParagraph(SECTION_HEADINGS.education, resume))
      for (const item of resume.education.filter(hasEducationItem)) {
        paragraphs.push(rowParagraph(item.institution, dateValue(item.startDate, item.endDate), resume))
        const line = formatEducationDetail(item)
        if (line) paragraphs.push(bodyParagraph(line, resume))
        if (item.location) paragraphs.push(bodyParagraph(item.location, resume))
      }
      continue
    }

    if (sectionId === 'experience' && shouldRender('experience')) {
      paragraphs.push(sectionTitleParagraph(SECTION_HEADINGS.experience, resume))
      for (const item of resume.experience.filter(hasExperienceItem)) {
        paragraphs.push(rowParagraph(formatEntryTitle(item.role, item.company), dateValue(item.startDate, item.endDate), resume))
        if (item.location) paragraphs.push(bodyParagraph(item.location, resume))
        for (const bullet of item.bullets.filter(Boolean)) {
          paragraphs.push(bulletParagraph(bullet, resume))
        }
      }
      continue
    }

    if (sectionId === 'projects' && shouldRender('projects')) {
      paragraphs.push(sectionTitleParagraph(SECTION_HEADINGS.projects, resume))
      for (const item of resume.projects.filter(hasProjectItem)) {
        paragraphs.push(rowParagraph(item.title, dateValue(item.startDate, item.endDate), resume))
        if (item.techStack.length > 0) paragraphs.push(bodyParagraph(`Tech: ${item.techStack.join(', ')}`, resume))
        if (item.projectLink) paragraphs.push(linkParagraph('Live: ', item.projectLink, item.projectLink, resume))
        if (item.repoLink) paragraphs.push(linkParagraph('Repo: ', item.repoLink, item.repoLink, resume))
        for (const bullet of item.bullets.filter(Boolean)) {
          paragraphs.push(bulletParagraph(bullet, resume))
        }
      }
      continue
    }

    if (sectionId === 'skills' && shouldRender('skills')) {
      paragraphs.push(sectionTitleParagraph(SECTION_HEADINGS.skills, resume))
      if (resume.skills.languages.length > 0) paragraphs.push(labelledParagraph('Languages:', resume.skills.languages.join(', '), resume))
      if (resume.skills.frameworks.length > 0) paragraphs.push(labelledParagraph('Frameworks:', resume.skills.frameworks.join(', '), resume))
      if (resume.skills.tools.length > 0) paragraphs.push(labelledParagraph('Tools:', resume.skills.tools.join(', '), resume))
      if (resume.skills.other.length > 0) paragraphs.push(labelledParagraph('Other:', resume.skills.other.join(', '), resume))
      continue
    }

    if (sectionId === 'certifications' && shouldRender('certifications')) {
      paragraphs.push(sectionTitleParagraph(SECTION_HEADINGS.certifications, resume))
      for (const item of resume.certifications.filter(hasCertificationItem)) {
        paragraphs.push(bulletParagraph(formatCertification(item, singleDate(item.date)), resume))
      }
      continue
    }

    if (sectionId === 'accomplishments' && shouldRender('accomplishments')) {
      paragraphs.push(sectionTitleParagraph(SECTION_HEADINGS.accomplishments, resume))
      for (const item of resume.accomplishments.filter(hasAccomplishmentItem)) {
        paragraphs.push(rowParagraph(item.title, dateValue(item.startDate, item.endDate), resume))
        const orgLine = [item.organization, item.location].filter(Boolean).join(' • ')
        if (orgLine) paragraphs.push(bodyParagraph(orgLine, resume))
        for (const bullet of item.bullets.filter(Boolean)) {
          paragraphs.push(bulletParagraph(bullet, resume))
        }
      }
      continue
    }

    if (sectionId === 'activities' && shouldRender('activities')) {
      paragraphs.push(sectionTitleParagraph(SECTION_HEADINGS.activities, resume))
      for (const item of resume.activities.filter(hasActivityItem)) {
        paragraphs.push(rowParagraph(formatEntryTitle(item.role, item.organization), dateValue(item.startDate, item.endDate), resume))
        if (item.location) paragraphs.push(bodyParagraph(item.location, resume))
        if (item.referenceUrl) {
          paragraphs.push(linkParagraph('', 'Reference / Certificate', item.referenceUrl, resume))
        }
      }
      continue
    }

    if (sectionId === 'volunteering' && shouldRender('volunteering')) {
      paragraphs.push(sectionTitleParagraph(SECTION_HEADINGS.volunteering, resume))
      for (const item of resume.volunteering.filter(hasVolunteeringItem)) {
        paragraphs.push(rowParagraph(formatEntryTitle(item.role, item.organization), dateValue(item.startDate, item.endDate), resume))
        if (item.location) paragraphs.push(bodyParagraph(item.location, resume))
        for (const bullet of item.bullets.filter(Boolean)) {
          paragraphs.push(bulletParagraph(bullet, resume))
        }
      }
      continue
    }

    if (sectionId === 'publications' && shouldRender('publications')) {
      paragraphs.push(sectionTitleParagraph(SECTION_HEADINGS.publications, resume))
      for (const item of resume.publications.filter(hasPublicationItem)) {
        paragraphs.push(rowParagraph(item.title, singleDate(item.date), resume))
        if (item.venue) paragraphs.push(bodyParagraph(item.venue, resume))
        if (item.url) paragraphs.push(linkParagraph('', item.url, item.url, resume))
      }
    }
  }

  return paragraphs
}

function createResumeDocxDocument(resume: Resume): Document {
  const options = resume.meta.documentOptions
  const linkValue = (label: string, url: string) => (options.linkDisplay === 'url' ? url : label || url)
  const contact = [resume.basics.email, resume.basics.phone, resume.basics.location].filter(Boolean).join(' • ')

  const linkRuns: Array<TextRun | ExternalHyperlink> = []
  resume.basics.links
    .filter((link) => !!link.url)
    .forEach((link, index) => {
      if (index > 0) {
        linkRuns.push(new TextRun({ text: ' • ', size: toDocxFontSize(options.fontSize), font: toDocxFontFamily(options.fontFamily) }))
      }

      const safeUrl = getSafeExternalUrl(link.url)
      if (!safeUrl) {
        linkRuns.push(new TextRun({
          text: linkValue(link.label, link.url),
          size: toDocxFontSize(options.fontSize),
          font: toDocxFontFamily(options.fontFamily),
        }))
        return
      }

      linkRuns.push(
        new ExternalHyperlink({
          link: safeUrl,
          children: [
            new TextRun({
              text: linkValue(link.label, link.url),
              color: toDocxAccent(options.accentColor),
              underline: { type: UnderlineType.SINGLE },
              size: toDocxFontSize(options.fontSize),
              font: toDocxFontFamily(options.fontFamily),
            }),
          ],
        }),
      )
    })

  const headerAlign = options.headerAlignment === 'left' ? AlignmentType.LEFT : AlignmentType.CENTER

  const children: Paragraph[] = [
    new Paragraph({
      alignment: headerAlign,
      spacing: { after: 80 },
      children: [
        new TextRun({
          text: resume.basics.name,
          bold: true,
          size: 34,
          color: toDocxAccent(options.accentColor),
          font: toDocxFontFamily(options.fontFamily),
        }),
      ],
    }),
  ]

  if (resume.basics.headline) {
    children.push(
      new Paragraph({
        alignment: headerAlign,
        spacing: { after: 60 },
        children: [
          new TextRun({
            text: resume.basics.headline,
            color: '374151',
            size: toDocxFontSize(options.fontSize),
            font: toDocxFontFamily(options.fontFamily),
          }),
        ],
      }),
    )
  }

  if (contact) {
    children.push(
      new Paragraph({
        alignment: headerAlign,
        spacing: { after: 60 },
        children: [
          new TextRun({
            text: contact,
            color: '374151',
            size: toDocxFontSize(options.fontSize),
            font: toDocxFontFamily(options.fontFamily),
          }),
        ],
      }),
    )
  }

  if (linkRuns.length > 0) {
    children.push(
      new Paragraph({
        alignment: headerAlign,
        spacing: { after: 100 },
        children: linkRuns,
      }),
    )
  }

  children.push(...renderSections(resume))

  return new Document({
    title: documentTitle(resume),
    creator: resume.basics.name || 'CV-Embed',
    lastModifiedBy: resume.basics.name || 'CV-Embed',
    sections: [
      {
        children,
      },
    ],
  })
}

/** Separate from the download so tests can read the file without a browser. */
export function renderResumeDocxBlob(resume: Resume): Promise<Blob> {
  return Packer.toBlob(createResumeDocxDocument(prepareForExport(resume)))
}

export async function downloadResumeDocx(resume: Resume, fileName: string): Promise<void> {
  const blob = await renderResumeDocxBlob(resume)
  const url = URL.createObjectURL(blob)
  const link = window.document.createElement('a')

  link.href = url
  link.download = fileName
  window.document.body.appendChild(link)
  link.click()
  link.remove()

  URL.revokeObjectURL(url)
}
