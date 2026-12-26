import type { CSSProperties } from 'react'
import type { DocumentOptions, Resume } from '../../types/resume'

export interface TemplateProps {
  resume: Resume
  /** Replaces the CV's own accent colour, for hosts that match their brand. */
  primaryColor?: string
  densityMode?: DocumentOptions['density']
}

/** The class names and accent colour that every template's outer element needs. */
export function paperProps({ resume, primaryColor, densityMode }: TemplateProps, extraClass = '') {
  const options = resume.meta.documentOptions
  return {
    className: [
      'resume-template',
      extraClass,
      `density-${densityMode ?? options.density}`,
      `header-${options.headerAlignment}`,
      `heading-${options.sectionHeadingStyle}`,
      `font-${options.fontFamily}`,
      `text-${options.fontSize}`,
      `line-${options.lineHeight}`,
    ].filter(Boolean).join(' '),
    style: { '--primary': primaryColor ?? options.accentColor } as CSSProperties,
  }
}
