import { describe, expect, it } from 'vitest'
import { createEmptyResume } from '../types/resume'
import { cleanExportText, documentTitle, formatCertification, prepareForExport } from './exportText'

const certification = { title: 'CKA', issuer: 'CNCF', date: '', credentialId: '', credentialUrl: '' }

describe('export text', () => {
  it('replaces characters that would make Word refuse the file', () => {
    expect(cleanExportText('Led team\u000bof five')).toBe('Led team of five')
    expect(cleanExportText('a\u0000b\u001fc\ufffe')).toBe('a b c ')
    expect(cleanExportText('half \ud83d emoji \ude00')).toBe('half   emoji  ')
  })

  it('leaves real text alone, including line breaks, tabs and emoji', () => {
    const text = 'Zoë\tрезюме 履歴書\nline two 😀'
    expect(cleanExportText(text)).toBe(text)
  })

  it('cleans nested fields without changing the original', () => {
    const resume = createEmptyResume()
    resume.experience = [{ company: 'A\u0007', role: '', location: '', startDate: '', endDate: '', bullets: ['x\u000by'] }]
    const cleaned = prepareForExport(resume)
    expect(cleaned.experience[0]).toMatchObject({ company: 'A ', bullets: ['x y'] })
    expect(cleaned.meta).toEqual(resume.meta)
    expect(resume.experience[0].bullets[0]).toBe('x\u000by')
  })

  it.each([
    [{}, '', 'CKA - CNCF'],
    [{ issuer: '' }, '', 'CKA'],
    [{ title: '' }, '', 'CNCF'],
    [{}, 'Jan 2026', 'CKA - CNCF (Jan 2026)'],
    [{ issuer: '', credentialUrl: 'https://example.com/c' }, '', 'CKA • https://example.com/c'],
    [{ credentialId: '42' }, '', 'CKA - CNCF • ID: 42'],
    [{ title: '', issuer: '', credentialId: '42' }, '', 'ID: 42'],
  ])('joins only the certification parts that exist (%#)', (parts, date, expected) => {
    expect(formatCertification({ ...certification, ...parts }, date)).toBe(expected)
  })

  it('titles the document after the person', () => {
    const resume = createEmptyResume()
    expect(documentTitle(resume)).toBe('CV')
    resume.basics.name = ' Ada Lovelace '
    expect(documentTitle(resume)).toBe('Ada Lovelace - CV')
  })
})
