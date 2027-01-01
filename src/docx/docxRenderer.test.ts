import { inflateRawSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'
import { normalizeResume } from '../lib/utils'
import { renderResumeDocxBlob } from './docxRenderer'

/** Reads one entry through the zip's central directory, which has the sizes. */
function readZipEntry(zip: Buffer, name: string): string {
  const end = zip.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]))
  let entry = zip.readUInt32LE(end + 16)
  for (let left = zip.readUInt16LE(end + 10); left > 0; left -= 1) {
    const nameLength = zip.readUInt16LE(entry + 28)
    const found = zip.toString('utf8', entry + 46, entry + 46 + nameLength)
    if (found === name) {
      const local = zip.readUInt32LE(entry + 42)
      const start = local + 30 + zip.readUInt16LE(local + 26) + zip.readUInt16LE(local + 28)
      const bytes = zip.subarray(start, start + zip.readUInt32LE(entry + 20))
      return (zip.readUInt16LE(entry + 10) === 8 ? inflateRawSync(bytes) : bytes).toString('utf8')
    }
    entry += 46 + nameLength + zip.readUInt16LE(entry + 30) + zip.readUInt16LE(entry + 32)
  }
  throw new Error(`${name} is not in the archive`)
}

async function render(data: unknown) {
  const blob = await renderResumeDocxBlob(normalizeResume(data))
  const zip = Buffer.from(await blob.arrayBuffer())
  return {
    document: readZipEntry(zip, 'word/document.xml'),
    core: readZipEntry(zip, 'docProps/core.xml'),
  }
}

describe('DOCX export', () => {
  it('links a header address typed without https, and leaves out one it cannot read', async () => {
    const { document } = await render({
      basics: { name: 'Ada', links: [{ label: 'LinkedIn', url: 'linkedin.com/in/ada' }, { label: 'Website', url: 'ask me' }] },
    })
    expect(document).toMatch(/<w:hyperlink [^>]*>(?:(?!<\/w:hyperlink>).)*LinkedIn/)
    expect(document).not.toContain('Website')
  })

  it('writes the content a reader needs, in section order', async () => {
    const { document } = await render({
      basics: { name: 'Ada Lovelace', summary: 'Writes programs.' },
      experience: [{ company: 'Analytical Engine', role: 'Programmer', startDate: '2024-01', bullets: ['Published the first algorithm'] }],
    })
    const positions = ['Ada Lovelace', 'Writes programs.', 'Programmer, Analytical Engine', 'Published the first algorithm']
      .map((text) => document.indexOf(text))
    expect(positions.every((position) => position > 0)).toBe(true)
    expect(positions).toEqual([...positions].sort((a, b) => a - b))
  })

  it('drops nothing: every value in every section reaches the file', async () => {
    const dates = { startDate: '2023-01', endDate: '2024-02' }
    const full = {
      basics: {
        name: 'v-name', headline: 'v-headline', email: 'v-email', phone: 'v-phone', location: 'v-location', summary: 'v-summary',
        links: [{ label: 'v-link', url: 'https://example.com/link' }],
      },
      education: [{ institution: 'v-school', degree: 'v-degree', field: 'v-field', cgpa: '9.1', location: 'v-campus', ...dates }],
      experience: [{ company: 'v-company', role: 'v-role', location: 'v-office', bullets: ['v-work'], ...dates }],
      projects: [{ title: 'v-project', projectLink: 'https://example.com/live', repoLink: 'https://example.com/repo', techStack: ['v-tech'], bullets: ['v-built'], ...dates }],
      skills: { languages: ['v-language'], frameworks: ['v-framework'], tools: ['v-tool'], other: ['v-other'] },
      certifications: [{ title: 'v-cert', issuer: 'v-issuer', date: '2024-03', credentialId: 'v-id', credentialUrl: 'https://example.com/cert' }],
      accomplishments: [{ title: 'v-award', organization: 'v-body', location: 'v-stage', bullets: ['v-won'], ...dates }],
      activities: [{ role: 'v-captain', organization: 'v-club', location: 'v-field-house', referenceUrl: 'https://example.com/ref', ...dates }],
      volunteering: [{ role: 'v-helper', organization: 'v-charity', location: 'v-town', bullets: ['v-helped'], ...dates }],
      publications: [{ title: 'v-paper', venue: 'v-journal', date: '2024-04', url: 'https://example.com/paper' }],
    }
    const { document } = await render(full)

    const values: string[] = []
    const collect = (value: unknown): void => {
      if (typeof value === 'string' && value.startsWith('v-')) values.push(value)
      else if (value && typeof value === 'object') Object.values(value).forEach(collect)
    }
    collect(full)
    expect(values.length).toBeGreaterThan(35)
    expect(values.filter((value) => !document.includes(value))).toEqual([])
    expect(document).toContain('CGPA 9.1')
    expect(document).toContain('Jan 2023 - Feb 2024')
  })

  it('writes headings and skill names the way the preview shows them', async () => {
    const data = (sectionHeadingStyle: string) => ({
      meta: { documentOptions: { sectionHeadingStyle, showSections: { skills: true } } },
      skills: { languages: ['Maths'] },
    })
    expect((await render(data('rule'))).document).toContain('>SKILLS<')
    for (const style of ['bold', 'minimal']) {
      const { document } = await render(data(style))
      expect(document).toContain('>Skills<')
      expect(document).toMatch(/<w:b\/>(?:(?!<w:t).)*<w:t[^>]*>Languages:</)
    }
  })

  it('never writes characters that make the file unreadable', async () => {
    const { document } = await render({
      basics: { name: 'Ada' },
      experience: [{ role: 'Lead', bullets: ['Led team\u000bof five', 'Bell\u0007here'] }],
    })
    // eslint-disable-next-line no-control-regex
    expect(document).not.toMatch(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/)
    expect(document).toContain('Led team of five')
  })

  it('names the author and title in the file properties', async () => {
    const { core } = await render({ basics: { name: 'Ada Lovelace' } })
    expect(core).toContain('<dc:creator>Ada Lovelace</dc:creator>')
    expect(core).toContain('<dc:title>Ada Lovelace - CV</dc:title>')
    expect(core).not.toContain('Un-named')
  })
})
